import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { major } from 'semver';
import vercel from '../vercel.json' with { type: 'json' };
import versions from '../versions.json' with { type: 'json' };

const latest = major(versions[0]);
const overview = {
  source: '/docs/api',
  destination: `/docs/api/v${latest}.x`,
  permanent: false,
};

test('redirects /docs/api to the latest API overview', () => {
  assert.deepEqual(
    vercel.redirects.find(r => r.source === '/docs/api'),
    overview
  );
});

test('updates only the API overview and wildcard redirects on a new major', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'webpack-doc-kit-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = join(directory, 'vercel.json');
  const cli = {
    source: '/docs/api/cli',
    destination: '/guides/cli',
    permanent: false,
  };
  const redirects = [cli, ...vercel.redirects];
  await writeFile(config, JSON.stringify({ ...vercel, redirects }));
  await writeFile(join(directory, 'versions.json'), JSON.stringify(versions));

  const script = join(
    import.meta.dirname,
    '../scripts/release/update-versions.mjs'
  );
  const next = latest + 1;
  execFileSync(process.execPath, [script, `v${next}.0.0`], { cwd: directory });

  const updated = JSON.parse(await readFile(config, 'utf8'));
  const target = `/docs/api/v${next}.x`;
  assert.deepEqual(
    updated.redirects.find(r => r.source === '/docs/api'),
    { ...overview, destination: target }
  );
  assert.equal(
    updated.redirects.find(r => r.source.startsWith('/docs/api/:path'))
      .destination,
    `${target}/:path`
  );
  assert.deepEqual(
    updated.redirects.find(r => r.source === cli.source),
    cli
  );
});
