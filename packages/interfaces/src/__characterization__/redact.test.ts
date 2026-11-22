import {describe, expect, it} from 'vitest';
import {shouldSkipOptionalFixture} from '../../scripts/capture-fixtures';
import {redact} from '../../scripts/redact';

describe('redact', () => {
  it('redacts secrets recursively and preserves ordinary values', () => {
    expect(redact({
      a: {psk: 'x', passkey: 'y', puk: 'z', passphrase: 'w', ssid: 'n'},
      wep: [{key: 'k'}],
    })).toEqual({
      a: {psk: 'REDACTED', passkey: 'REDACTED', puk: 'REDACTED', passphrase: 'REDACTED', ssid: 'n'},
      wep: [{key: 'REDACTED'}],
    });
  });

  it('skips only optional interlayer fixtures when response status is 404', () => {
    expect(shouldSkipOptionalFixture('show_sc_interface_ipoe.json', 404)).toBe(true);
    expect(shouldSkipOptionalFixture('show_sc_interface_ipvc.json', 404)).toBe(true);
    expect(shouldSkipOptionalFixture('show_sc_interface_ipvc.json', 503)).toBe(false);
    expect(shouldSkipOptionalFixture('show_sc_interface.json', 404)).toBe(false);
  });
});
