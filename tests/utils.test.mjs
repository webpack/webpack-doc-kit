import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path/posix';
import { test } from 'node:test';
import { getSources } from '../scripts/markdown/api/utils.mjs';

test('ignores cached webpack versions not listed in versions.json', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'webpack-doc-kit-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  await mkdir(join(directory, '.cache', 'webpack', 'v5.109.2'), {
    recursive: true,
  });
  await mkdir(join(directory, '.cache', 'webpack', 'v5.114.1'), {
    recursive: true,
  });

  await writeFile(
    join(directory, 'versions.json'),
    JSON.stringify(['v5.114.1'])
  );

  assert.deepEqual(await getSources(directory), [
    join(directory, '.cache', 'webpack', 'v5.114.1'),
  ]);
});
