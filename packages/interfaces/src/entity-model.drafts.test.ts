import {describe, expect, it} from 'vitest';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import {ClatEntity} from './entity/ip46/clat.entity';
import {PppoeEntity} from './entity/tunnel/pppoe.entity';
import {loadScenario, scenarioModel} from './__fixtures__/loader';

const SCENARIO = 'ethernet';

function modelAndCollection() {
  const {responses, runtime} = loadScenario(SCENARIO);
  const model = scenarioModel(SCENARIO, runtime);
  const collection = model.fromResponses(responses);
  const ipoe = collection.get('GigabitEthernet1');

  if (!ipoe) {
    throw new Error('Test fixture is missing GigabitEthernet1');
  }

  return {model, collection, ipoe};
}

describe('EntityModel drafts', () => {
  it('marks only created entities as drafts', () => {
    const {model, collection} = modelAndCollection();

    expect(collection.entities.every((entity) => entity.isDraft === false)).toBe(true);
    expect(collection.get('GigabitEthernet1')?.isDraft).toBe(false);

    const draft = collection.create(PppoeEntity);

    expect(draft.isDraft).toBe(true);
    expect(
      model.fromResponses(loadScenario(SCENARIO).responses).entities.every((entity) => entity.isDraft === false),
    ).toBe(true);
  });

  it('keeps drafts in the collection and excludes them from deviceEntities', () => {
    const {collection, ipoe} = modelAndCollection();
    const draft = collection.create(ClatEntity, {parent: ipoe});

    expect(ipoe.collection?.entities).toContain(draft);
    expect(ipoe.deviceEntities).not.toContain(draft);
  });

  it('counts drafts when choosing a name', () => {
    const {collection} = modelAndCollection();
    const first = collection.create(PppoeEntity);
    const second = collection.create(PppoeEntity);

    expect(second.name).not.toBe(first.name);
  });

  it('ignores drafts in package lookups', () => {
    const {collection, ipoe} = modelAndCollection();
    const childrenBeforeDraft = ipoe.getIp46Children().map((entity) => entity.name);

    expect(childrenBeforeDraft).not.toEqual([]);

    const draft = collection.create(ClatEntity, {parent: ipoe});

    draft.dto.show['traits'] = ['Ip46'];

    expect(collection.get(draft.name)).toBeNull();
    expect(
      ipoe.collection?.entities.filter(
        (entity) => entity.name.startsWith(`${ipoe.name}/`) && entity.hasNdmTrait('Ip46'),
      ),
    )
      .toContain(draft);
    expect(ipoe.getIp46Children().map((entity) => entity.name)).toEqual(childrenBeforeDraft);
    expect(draft.getEntityByName(ipoe.name)).toBe(ipoe);
  });
});

describe('InterfaceCollection.discard', () => {
  it('removes a draft', () => {
    const {collection} = modelAndCollection();
    const draft = collection.create(PppoeEntity);

    collection.discard(draft);

    expect(collection.entities).not.toContain(draft);
    expect(draft.collection).toBeNull();
  });

  it('refuses to discard an entity read from the device', () => {
    const {collection, ipoe} = modelAndCollection();
    const sizeBeforeDiscard = collection.size;

    expect(() => collection.discard(ipoe)).toThrow(ipoe.name);
    expect(collection.size).toBe(sizeBeforeDiscard);
  });

  it('frees the name of a discarded draft', () => {
    const {collection} = modelAndCollection();
    const first = collection.create(PppoeEntity);
    const firstName = first.name;

    collection.discard(first);

    const second = collection.create(PppoeEntity);

    expect(second.name).toBe(firstName);
  });

  it('ignores a draft that is not in the collection', () => {
    const {collection} = modelAndCollection();
    const draft = collection.create(PppoeEntity);

    collection.discard(draft);

    expect(() => collection.discard(draft)).not.toThrow();
  });
});

describe('InterfaceCollection.discard draft descendants', () => {
  it('discards draft descendants but keeps device descendants', () => {
    const {responses, runtime} = loadScenario('ethernet');
    const savedClatId = 'GigabitEthernet1/Vlan77/Clat9';

    responses.show[savedClatId] = {type: 'Clat', id: savedClatId, traits: ['Ip46']};

    const model = scenarioModel('ethernet', runtime);
    const collection = model.fromResponses(responses);
    const parent = collection.get('GigabitEthernet1');

    if (!parent) {
      throw new Error('Test fixture is missing GigabitEthernet1');
    }

    const vlan = collection.create(VlanEntity, {parent, index: 77});
    const clat = collection.create(ClatEntity, {parent: vlan});
    const savedClat = collection.get(savedClatId);

    if (!savedClat) {
      throw new Error(`Test fixture is missing ${savedClatId}`);
    }

    collection.discard(vlan);

    expect(collection.entities).not.toContain(vlan);
    expect(collection.entities).not.toContain(clat);
    expect(collection.entities).toContain(savedClat);
    expect(collection.get(savedClatId)).toBe(savedClat);
    expect(vlan.collection).toBeNull();
    expect(clat.collection).toBeNull();
  });
});
