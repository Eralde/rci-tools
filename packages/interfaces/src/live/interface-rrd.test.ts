import {expect, it} from 'vitest';
import {interfaceRrdQuery} from './interface-rrd';

it('builds txspeed and rxspeed queries with numeric detail', () => {
  expect(interfaceRrdQuery('GigabitEthernet0/3', 'txspeed', 2)).toEqual({
    path: 'show.interface.rrd',
    data: {name: 'GigabitEthernet0/3', detail: 2, attribute: 'txspeed'},
  });
  expect(interfaceRrdQuery('GigabitEthernet0/3', 'rxspeed')).toEqual({
    path: 'show.interface.rrd',
    data: {name: 'GigabitEthernet0/3', detail: 0, attribute: 'rxspeed'},
  });
});
