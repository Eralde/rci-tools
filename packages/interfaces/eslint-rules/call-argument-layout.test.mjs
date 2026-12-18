import {RuleTester} from 'eslint';
import {describe, it} from 'vitest';
import rule from './call-argument-layout.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();

ruleTester.run('call-argument-layout', rule, {
  valid: [
    'function run() { consume(value); }',
    'function run() { return consume({\n  enabled: true,\n}); }',
    'function run() { consume(first, second); }',
    [
      'function run() {',
      '  this.mtu = new StringField(',
      '    entity,',
      '    \'ip.mtu\',',
      '    {',
      '      requires: options.unavailable?.includes(\'mtu\') ? [unavailable()] : [],',
      '    },',
      '  );',
      '}',
    ].join('\n'),
    [
      'function run() {',
      '  const value = items',
      '    .map((item) => item)',
      '    .reduce((a, b) => a + b, 0);',
      '}',
    ].join('\n'),
    [
      'function run() {',
      '  consume(',
      '    a, // first',
      '    b, // second',
      '  );',
      '}',
    ].join('\n'),
    'describe(\'suite\', () => { it(\'case\', () => { run(); }); });',
    'it.each(cases)(\'case %s\', (value) => { expect(value).toBeTruthy(); });',
    'test.skip(\'case\', async () => { await run(); });',
    [
      'describe(',
      '  \'suite\',',
      '  () => {',
      '    run();',
      '  },',
      ');',
    ].join('\n'),
    [
      'it.each`',
      '  a | b',
      '  ${1} | ${2}',
      '`(\'adds $a\', ({a, b}) => {',
      '  expect(a + b).toBe(b);',
      '});',
    ].join('\n'),
    [
      'it(',
      '  \'t\',',
      '  async () => {',
      '    await run();',
      '  },',
      '  10_000,',
      ');',
    ].join('\n'),
  ],
  invalid: [
    {
      code: [
        'function run() {',
        '  this.mtu = new StringField(entity, \'ip.mtu\', {',
        '    requires: [unavailable()],',
        '  });',
        '}',
      ].join('\n'),
      output: [
        'function run() {',
        '  this.mtu = new StringField(',
        '    entity,',
        '    \'ip.mtu\',',
        '    {',
        '      requires: [unavailable()],',
        '    },',
        '  );',
        '}',
      ].join('\n'),
      errors: [{messageId: 'layout'}],
    },
    {
      code: [
        'function run() {',
        '  register(\'topic\', () => {',
        '    handle();',
        '  });',
        '}',
      ].join('\n'),
      output: [
        'function run() {',
        '  register(',
        '    \'topic\',',
        '    () => {',
        '      handle();',
        '    },',
        '  );',
        '}',
      ].join('\n'),
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = consume(\n    first, /* next argument */ second,\n  );\n}',
      output: 'function run() {\n  const result = consume(\n    first,\n    /* next argument */\n    second,\n  );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: [
        'foo(/* enabled */ true, /* retries */ 3, {',
        '  c: 1,',
        '});',
      ].join('\n'),
      output: [
        'foo(',
        '  /* enabled */',
        '  true,',
        '  /* retries */',
        '  3,',
        '  {',
        '    c: 1,',
        '  },',
        ');',
      ].join('\n'),
      errors: [{messageId: 'layout'}],
    },
    {
      code: [
        'function run() {',
        '  const result = consume(first, // first',
        '    second, // second',
        '  );',
        '}',
      ].join('\n'),
      output: [
        'function run() {',
        '  const result = consume(',
        '    first, // first',
        '    second, // second',
        '  );',
        '}',
      ].join('\n'),
      errors: [{messageId: 'layout'}],
    },
    {
      code: [
        'function run() {',
        '  const result = consume(first, (value) => {',
        '    return value;',
        '  }, second);',
        '}',
      ].join('\n'),
      output: [
        'function run() {',
        '  const result = consume(',
        '    first,',
        '    (value) => {',
        '      return value;',
        '    },',
        '    second,',
        '  );',
        '}',
      ].join('\n'),
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = outer(inner(first, second),\n    third);\n}',
      output: 'function run() {\n  const result = outer(\n    inner(first, second),\n    third,\n  );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = source\n    .pipe(\n    first,\n      second,\n  );\n}',
      output: 'function run() {\n  const result = source\n    .pipe(\n      first,\n      second,\n    );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = format(`first\n    second`, value);\n}',
      output: 'function run() {\n  const result = format(\n    `first\n    second`,\n    value,\n  );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = target?.(first,\n    second);\n}',
      output: 'function run() {\n  const result = target?.(\n    first,\n    second,\n  );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'function run() {\n  const result = new Widget(first,\n    second);\n}',
      output: 'function run() {\n  const result = new Widget(\n    first,\n    second,\n  );\n}',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'foo((a || b), {\n  c: 1,\n});',
      output: 'foo(\n  (a || b),\n  {\n    c: 1,\n  },\n);',
      errors: [{messageId: 'layout'}],
    },
    {
      code: 'foo(a, (b || c)\n);',
      output: 'foo(\n  a,\n  (b || c),\n);',
      errors: [{messageId: 'layout'}],
    },
  ],
});
