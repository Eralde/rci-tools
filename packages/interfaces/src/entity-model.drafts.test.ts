import {describe, expect, it} from 'vitest';
import {VlanEntity} from './entity/ethernet/vlan.entity';
import {ClatEntity} from './entity/ip46/clat.entity';
import {PppoeEntity} from './entity/tunnel/pppoe.entity';
import {loadScenario, scenarioDto, scenarioModel} from './__characterization__/harness';

const SCENARIO = 'tunnel-ip46';

function modelAndCollection() {
  const {responses, runtime} = loadScenario(SCENARIO);
  const model = scenarioModel(SCENARIO, runtime);
  const collection = model.fromResponses(responses);
  const ipoe = collection.find((entity) => entity.name === 'GigabitEthernet1');

  if (!ipoe) {
    throw new Error('Test fixture is missing GigabitEthernet1');
  }

  return {model, collection, ipoe};
}

describe('EntityModel drafts', () => {
  it('marks only created entities as drafts', () => {
    const {model, collection} = modelAndCollection();

    expect(collection.every((entity) => entity.isDraft === false)).toBe(true);
    expect(model.fromDto(scenarioDto(SCENARIO, 'GigabitEthernet1')).isDraft).toBe(false);

    const draft = model.createEntity(collection, PppoeEntity);

    expect(draft.isDraft).toBe(true);
    expect(
      model.fromResponses(loadScenario(SCENARIO).responses).every((entity) => entity.isDraft === false),
    ).toBe(true);
  });

  it('keeps drafts in the collection and excludes them from deviceEntities', () => {
    const {model, collection, ipoe} = modelAndCollection();
    const draft = model.createEntity(collection, ClatEntity, {parent: ipoe});

    expect(ipoe.collection).toContain(draft);
    expect(ipoe.deviceEntities).not.toContain(draft);
  });

  it('counts drafts when choosing a name', () => {
    const {model, collection} = modelAndCollection();
    const first = model.createEntity(collection, PppoeEntity);
    const second = model.createEntity(collection, PppoeEntity);

    expect(second.name).not.toBe(first.name);
  });

  it('ignores drafts in package lookups', () => {
    const {model, collection, ipoe} = modelAndCollection();
    const childrenBeforeDraft = ipoe.getIp46Children().map((entity) => entity.name);
    const draft = model.createEntity(collection, ClatEntity, {parent: ipoe});

    draft.dto.show['traits'] = ['Ip46'];

    expect(ipoe.getEntityByName(draft.name)).toBeNull();
    expect(ipoe.collection.filter((entity) => entity.name.startsWith(`${ipoe.name}/`) && entity.hasNdmTrait('Ip46')))
      .toContain(draft);
    expect(ipoe.getIp46Children().map((entity) => entity.name)).toEqual(childrenBeforeDraft);
    expect(draft.getEntityByName(ipoe.name)).toBe(ipoe);
  });
});

describe('EntityModel.discardEntity', () => {
  it('removes a draft', () => {
    const {model, collection} = modelAndCollection();
    const draft = model.createEntity(collection, PppoeEntity);

    model.discardEntity(collection, draft);

    expect(collection).not.toContain(draft);
    expect(draft.collection).toEqual([]);
  });

  it('refuses to discard an entity read from the device', () => {
    const {model, collection, ipoe} = modelAndCollection();
    const lengthBeforeDiscard = collection.length;

    expect(() => model.discardEntity(collection, ipoe)).toThrow(ipoe.name);
    expect(collection).toHaveLength(lengthBeforeDiscard);
  });

  it('frees the name of a discarded draft', () => {
    const {model, collection} = modelAndCollection();
    const first = model.createEntity(collection, PppoeEntity);
    const firstName = first.name;

    model.discardEntity(collection, first);

    const second = model.createEntity(collection, PppoeEntity);

    expect(second.name).toBe(firstName);
  });

  it('ignores a draft that is not in the collection', () => {
    const {model, collection} = modelAndCollection();
    const draft = model.createEntity(collection, PppoeEntity);

    model.discardEntity(collection, draft);

    expect(() => model.discardEntity(collection, draft)).not.toThrow();
  });
});

describe('EntityModel.discardEntity draft descendants', () => {
  it('discards draft descendants', () => {
    const {responses, runtime} = loadScenario('ethernet');
    const model = scenarioModel('ethernet', runtime);
    const collection = model.fromResponses(responses);
    const parent = collection.find((entity) => entity.name === 'GigabitEthernet0');

    if (!parent) {
      throw new Error('Test fixture is missing GigabitEthernet0');
    }

    const vlan = model.createEntity(collection, VlanEntity, {parent});
    const clat = model.createEntity(collection, ClatEntity, {parent: vlan});
    const saved = model.fromDto({
      sc: {},
      show: {type: 'Clat', id: `${vlan.name}/Clat9`, traits: ['Ip46']},
      allIpoe: [],
      allIpvc: [],
    });

    collection.push(saved);
    saved.attach(collection);

    expect(saved.isDraft).toBe(false);

    model.discardEntity(collection, vlan);

    expect(collection).not.toContain(vlan);
    expect(collection).not.toContain(clat);
    expect(collection).toContain(saved);
    expect(vlan.collection).toEqual([]);
    expect(clat.collection).toEqual([]);
    expect(saved.collection).toBe(collection);
  });
});
