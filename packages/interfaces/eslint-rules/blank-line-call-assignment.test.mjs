import {RuleTester} from 'eslint';
import {describe, it} from 'vitest';
import rule from './blank-line-call-assignment.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester();

ruleTester.run('blank-line-call-assignment', rule, {
  valid: [
    'function run() { save(); close(); }',
    'function run() { const value = 1; other += 2; let next; var last = 4; }',
    'function run() { save(); return value; }',
    'function run() { new Worker(); value = 1; }',
    'function run() { value++; save(); }',
    'save(); value = 1;',
    'function run() { if (ready) save(); value = 1; }',
  ],
  invalid: [
    {
      code: 'function run() {\n  save();\n  value = 1;\n}',
      output: 'function run() {\n  save();\n\n  value = 1;\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() {\n  value ||= 1;\n  save();\n}',
      output: 'function run() {\n  value ||= 1;\n\n  save();\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'async function run() {\n  await save();\n  value = 1;\n}',
      output: 'async function run() {\n  await save();\n\n  value = 1;\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() {\n  target?.();\n  value = 1;\n}',
      output: 'function run() {\n  target?.();\n\n  value = 1;\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() {\n  save();\n  // assignment note\n  value = 1;\n}',
      output: 'function run() {\n  save();\n\n  // assignment note\n  value = 1;\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() {\n  save(); // call note\n  value = 1;\n}',
      output: 'function run() {\n  save(); // call note\n\n  value = 1;\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() { save(); value = 1; }',
      output: 'function run() { save();\n\nvalue = 1; }',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'function run() {\n  fixtures.push(fixture);\n  const root = getRoot();\n}',
      output: 'function run() {\n  fixtures.push(fixture);\n\n  const root = getRoot();\n}',
      errors: [{messageId: 'blankLine'}],
    },
    {
      code: 'async function run() {\n  const instance = await create();\n  await stabilize();\n}',
      output: 'async function run() {\n  const instance = await create();\n\n  await stabilize();\n}',
      errors: [{messageId: 'blankLine'}],
    },
  ],
});
