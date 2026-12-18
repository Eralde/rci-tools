import {expect, it} from 'vitest';
import {interfaceRrd} from './interface-rrd';

it('builds txspeed and rxspeed queries with numeric detail', () => {
  expect(JSON.stringify(interfaceRrd('txspeed', 2).query({name: 'GigabitEthernet0/3'}))).toBe(
    JSON.stringify({
      path: 'show.interface.rrd',
      data: {name: 'GigabitEthernet0/3', detail: 2, attribute: 'txspeed'},
    }),
  );
  expect(JSON.stringify(interfaceRrd('rxspeed').query({name: 'GigabitEthernet0/3'}))).toBe(
    JSON.stringify({
      path: 'show.interface.rrd',
      data: {name: 'GigabitEthernet0/3', detail: 0, attribute: 'rxspeed'},
    }),
  );
});

it('preserves a record reply for the consumer RRD parser', () => {
  const reply = {txspeed: [{time: 1, value: 100}]};

  expect(interfaceRrd('txspeed').parse(reply, {name: 'GigabitEthernet0/3'})).toBe(reply);
  expect(interfaceRrd('txspeed').parse(null, {name: 'GigabitEthernet0/3'})).toBeNull();
});
