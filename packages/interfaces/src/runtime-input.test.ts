import {describe, expect, it} from 'vitest';
import {createEntityModel} from './entity-model';
import type {RuntimeInput} from './context';
import {SegmentEntity} from './entity/segment/segment.entity';
import {WifiMasterEntity} from './entity/wifi/wifi-master.entity';
import {WifiStationEntity} from './entity/wifi/wifi-station.entity';
import {WIFI_BAND} from './rci';
import {loadScenario} from './__characterization__/harness';
import {SCENARIOS} from './__characterization__/probes';

describe('runtime input', () => {
  it('builds every fixture, reports status, and builds write queries without constants', () => {
    let sawDefaultMaster = false;
    let sawDefaultStation = false;
    let sawHomeSegment = false;

    for (const scenarioName of SCENARIOS) {
      const {responses, runtime: fixtureRuntime} = loadScenario(scenarioName);

      expect(fixtureRuntime).not.toHaveProperty('constants');

      const runtime: RuntimeInput = {
        mode: fixtureRuntime.mode,
        components: fixtureRuntime.components,
        features: fixtureRuntime.features,
      };
      const model = createEntityModel({runtime: () => runtime});
      const collection = model.fromResponses(responses);

      expect(runtime).not.toHaveProperty('constants');
      expect(collection.entities.length).toBeGreaterThan(0);

      for (const entity of collection.entities) {
        expect(entity.getStatus().status).toBeTruthy();
        expect(entity.description.writeConfig(`r3:${scenarioName}:${entity.name}`)).toHaveLength(1);

        if (entity instanceof SegmentEntity && entity.name === 'Bridge0') {
          expect(entity.isHomeSegment()).toBe(true);
          sawHomeSegment = true;
        }

        if (entity instanceof WifiMasterEntity && entity.name === 'WifiMaster0') {
          expect(entity.band()).toBe(WIFI_BAND.BAND_2_GHZ);
          sawDefaultMaster = true;
        }

        if (entity instanceof WifiStationEntity && entity.name.startsWith('WifiMaster0/')) {
          expect(entity.getBand()).toBe(WIFI_BAND.BAND_2_GHZ);
          expect(entity.wifi.band()).toBe(WIFI_BAND.BAND_2_GHZ);
          sawDefaultStation = true;
        }
      }
    }

    expect(sawDefaultMaster).toBe(true);
    expect(sawDefaultStation).toBe(true);
    expect(sawHomeSegment).toBe(true);
  });

  it('identifies DSL devices from installed components only', () => {
    const cases = [
      {components: {}, expected: false},
      {components: {dsl: true}, expected: true},
      {components: {usbdsl: true}, expected: true},
    ];

    for (const {components, expected} of cases) {
      const runtime: RuntimeInput = {mode: 'router', components, features: {}};
      const model = createEntityModel({runtime: () => runtime});

      expect(model.context.isDslDevice()).toBe(expected);
    }
  });
});
