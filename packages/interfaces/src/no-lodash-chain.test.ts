import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';

const SOURCE_DIRECTORY = fileURLToPath(new URL('.', import.meta.url));
const CHAIN_CALL = new RegExp(String.raw`\.\s*cha` + String.raw`in\s*\(`);

const findTypeScriptFiles = (directory: string): string[] => {
  return readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      return findTypeScriptFiles(entryPath);
    }

    if (entry.isFile() && entry.name.endsWith('.ts')) {
      return [entryPath];
    }

    return [];
  });
};

describe('lodash chain bundling guard', () => {
  it('rejects chain calls because lodash-es chain methods can be dropped from bundles', () => {
    const matches = findTypeScriptFiles(SOURCE_DIRECTORY)
      .filter((filePath) => CHAIN_CALL.test(readFileSync(filePath, 'utf8')));

    expect(matches).toEqual([]);
  });
});
