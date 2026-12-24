import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('ignores cached webpack versions not listed in versions.json', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'webpack-doc-kit-'));

  t.after(() => rm(directory, { recursive: true, force: true }));

  await mkdir(join(directory, '.cache/webpack/v5.109.2'), {
    recursive: true,
  });

  await mkdir(join(directory, '.cache/webpack/v5.114.1'), {
    recursive: true,
  });

  await writeFile(
    join(directory, 'versions.json'),
    JSON.stringify(['v5.114.1'])
  );

  const moduleUrl = new URL(
    '../scripts/markdown/api/utils.mjs',
    import.meta.url
  ).href;

  const output = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { getSources } from ${JSON.stringify(moduleUrl)};
       console.log(JSON.stringify(await getSources()));`,
    ],
    { cwd: directory, encoding: 'utf8' }
  );

  assert.deepEqual(JSON.parse(output), ['.cache/webpack/v5.114.1']);
});
