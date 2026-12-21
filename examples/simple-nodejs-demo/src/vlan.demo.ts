import inquirer from 'inquirer';
import {firstValueFrom} from 'rxjs';
import type {RciQuery} from '@rci-tools/core';
import {
  type DeviceProfile,
  type EntityModel,
  type InterfaceCollection,
  type InterfaceEntityType,
  type ModelLogger,
  type SnapshotQueryKey,
  VlanEntity,
  createEntityModel,
  fromResults,
  snapshotQueries,
} from '@rci-tools/interfaces';
import type {RciService} from './rci.service';

type RecordValue = Record<string, unknown>;
type CommandError = RecordValue & {status: 'error'};

const VLAN_DESCRIPTION = 'rci-tools demo';
const VLAN_MTU = '1400';
const FIRST_DEMO_VLAN_ID = 4000;
const LAST_DEMO_VLAN_ID = 4093;

const asRecord = (value: unknown): RecordValue => {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as RecordValue
    : {};
};

// `show version` lists features and components as a comma-separated string
const toFlags = (value: unknown): Record<string, boolean> => {
  const names = typeof value === 'string'
    ? value.split(',').map((name) => name.trim()).filter(Boolean)
    : [];

  return Object.fromEntries(names.map((name) => [name, true]));
};

// The demo uses a high VLAN ID so it does not take an ID a real network may need.
// `collection.create()` could pick the first free index itself, but that would start from 1.
export const pickFreeVlanIndex = (collection: InterfaceCollection, parent: InterfaceEntityType): number => {
  const names = new Set(collection.entities.map((entity) => entity.name));

  for (let index = FIRST_DEMO_VLAN_ID; index <= LAST_DEMO_VLAN_ID; index += 1) {
    if (!names.has(`${parent.name}/Vlan${index}`)) {
      return index;
    }
  }

  throw new Error(`No free VLAN ID from ${FIRST_DEMO_VLAN_ID} to ${LAST_DEMO_VLAN_ID} under ${parent.name}`);
};

export const buildCreationQueries = (draft: VlanEntity): RciQuery[] => {
  return [
    ...draft.lifecycle.makeCreationQueries(),
    ...draft.description.writeConfig(VLAN_DESCRIPTION),
    ...draft.ip.mtu.writeConfig(VLAN_MTU),
  ];
};

export const collectCommandErrors = (response: unknown): CommandError[] => {
  const errors: CommandError[] = [];
  const visited = new WeakSet<object>();

  const visit = (value: unknown): void => {
    if (value === null || typeof value !== 'object' || visited.has(value)) {
      return;
    }

    visited.add(value);

    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    const record = value as RecordValue;

    if (record['status'] === 'error') {
      errors.push(record as CommandError);
    }

    Object.values(record).forEach(visit);
  };

  visit(response);

  return errors;
};

const logCommandErrors = (label: string, response: unknown): Error | undefined => {
  const errors = collectCommandErrors(response);

  errors.forEach((error) => console.error(`${label}: RCI command error`, error));

  return errors.length > 0 ? new Error(`${label} returned ${errors.length} RCI command error(s)`) : undefined;
};

const readRuntime = async (rciService: RciService): Promise<DeviceProfile> => {
  const [systemMode, version] = await firstValueFrom(
    rciService.executeStrict([
      {path: 'show.system.mode'},
      {path: 'show.version'},
    ]),
  ) as unknown[];
  const ndw = asRecord(asRecord(version)['ndw']);

  return {
    mode: String(asRecord(systemMode)['active'] || 'router'),
    components: toFlags(ndw['components']),
    features: toFlags(ndw['features']),
  };
};

// Reads the interfaces from the device. Every call returns a new collection without drafts.
const readCollection = async (
  rciService: RciService,
  model: EntityModel,
  runtime: DeviceProfile,
): Promise<InterfaceCollection> => {
  const queries = snapshotQueries(runtime);
  const replies = await firstValueFrom(rciService.executeStrict(queries)) as unknown[];
  const results: Partial<Record<SnapshotQueryKey, RecordValue>> = {};

  queries.forEach(({key}, index) => {
    const reply = replies[index];

    if (reply !== undefined) {
      results[key] = asRecord(reply);
    }
  });

  return model.fromResponses(fromResults(results));
};

const findVlan = (collection: InterfaceCollection, name: string): VlanEntity | null => {
  const entity = collection.get(name);

  return entity instanceof VlanEntity ? entity : null;
};

const confirmCreation = async (): Promise<boolean> => {
  const {confirmed} = await inquirer.prompt<{confirmed: boolean}>([
    {
      type: 'confirm',
      name: 'confirmed',
      message: 'Create and then delete this temporary VLAN interface?',
      default: false,
    },
  ]);

  return confirmed;
};

// Deletes the VLAN using the entity read from the device, then checks that it is gone
const deleteVlan = async (
  rciService: RciService,
  model: EntityModel,
  runtime: DeviceProfile,
  name: string,
): Promise<void> => {
  const saved = findVlan(await readCollection(rciService, model, runtime), name);

  if (!saved) {
    console.log(`VLAN interface ${name} was not created; nothing to delete.`);
    return;
  }

  const response = await firstValueFrom(rciService.executeStrict(saved.lifecycle.makeDeletionQueries()));
  const deletionError = logCommandErrors('VLAN deletion', response);

  if (deletionError) {
    throw deletionError;
  }

  const isGone = !findVlan(await readCollection(rciService, model, runtime), name);

  console.log(`VLAN interface ${name} ${isGone ? 'is gone' : 'is still present'}.`);

  if (!isGone) {
    throw new Error(`VLAN interface ${name} remains after deletion`);
  }
};

export const runVlanDemo = async (rciService: RciService): Promise<void> => {
  console.log('\n----------------------------------------------------------\n');
  console.log('VLAN interface demo');

  const runtime = await readRuntime(rciService);
  const logger: ModelLogger = {
    info: (message, ...data) => console.info(message, ...data),
    warning: (message, ...data) => console.warn(message, ...data),
    error: (message, ...data) => console.error(message, ...data),
  };
  const model = createEntityModel({runtime: () => runtime, logger});
  const collection = await readCollection(rciService, model, runtime);
  const parent = collection.get('GigabitEthernet0');

  if (!parent) {
    console.log('VLAN demo skipped: GigabitEthernet0 was not found.');
    return;
  }

  const index = pickFreeVlanIndex(collection, parent);
  // A draft: it exists only in `collection` until its queries are sent
  const draft = collection.create(VlanEntity, {parent, index});
  const {name} = draft;

  console.log(
    `This demo will create ${name}, set description "${VLAN_DESCRIPTION}" and IP MTU ${VLAN_MTU}, then delete it.`,
  );
  console.log(`${name}: isDraft = ${draft.isDraft}`);

  if (!(await confirmCreation())) {
    // The queries were not sent: remove the draft from the collection
    collection.discard(draft);
    console.log('VLAN demo cancelled; device configuration was not changed.');
    return;
  }

  let runFailed = false;

  try {
    const response = await firstValueFrom(rciService.executeStrict(buildCreationQueries(draft)));
    const writeError = logCommandErrors('VLAN creation', response);

    if (writeError) {
      throw writeError;
    }

    // Do not use the draft after sending its queries: read the interface from the device again
    const saved = findVlan(await readCollection(rciService, model, runtime), name);

    if (!saved) {
      throw new Error(`VLAN interface ${name} was not found after creation`);
    }

    console.log(
      'Read back VLAN settings:',
      {
        name: saved.name,
        isDraft: saved.isDraft,
        description: saved.description.readConfig(),
        'ip.mtu': saved.ip.mtu.readConfig(),
      },
    );
  } catch (error) {
    runFailed = true;
    throw error;
  } finally {
    // The queries were sent, so the draft is no longer needed in any case
    collection.discard(draft);

    try {
      await deleteVlan(rciService, model, runtime, name);
    } catch (cleanupError) {
      console.error('VLAN cleanup failed:', cleanupError);
      console.error(`Manual cleanup command: no interface ${name}`);

      if (!runFailed) {
        throw cleanupError;
      }
    }
  }
};
