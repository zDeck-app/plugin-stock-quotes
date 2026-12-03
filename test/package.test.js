import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cp, lstat, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { packageZdx } from '../scripts/package-zdx.mjs';
import { validateManifest } from '../vendor/plugin-sdk/index.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sdkNames = ['index.js', 'index.d.ts', 'package.json', 'LICENSE'];
const runtimeNames = ['manifest.json', 'main.js', 'stock-quotes.js', 'README.md', 'LICENSE', 'NOTICE', 'package.json',
  ...sdkNames.map(name => `node_modules/@zdeck/plugin-sdk/${name}`)].sort();
function run(command, args, cwd, input) {
  const result = spawnSync(command, args, { cwd, input, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout;
}
const text = bytes => Buffer.from(bytes).toString('utf8');
const json = bytes => JSON.parse(text(bytes));

// Read only this known npm fixture: assert exact bounded regular members before inspecting bytes.
function npmFiles(raw) {
  const tar = gunzipSync(raw, { maxOutputLength: 2 * 1024 * 1024 });
  const files = new Map();
  let offset = 0;
  while (offset + 512 <= tar.length && tar[offset] !== 0) {
    const header = tar.subarray(offset, offset + 512);
    const field = (start, length) => text(header.subarray(start, start + length)).replace(/\0.*$/s, '');
    const name = field(0, 100);
    assert.ok(['package/package.json', 'package/README.md', 'package/LICENSE', 'package/info.md', 'package/dist/stock-quotes.zdx'].includes(name));
    assert.ok(!files.has(name));
    assert.ok(header[156] === 0 || header[156] === 48, 'Only regular files; no links or special entries');
    assert.equal(field(345, 155), '');
    const sizeField = field(124, 12).trim();
    assert.match(sizeField, /^[0-7]+$/);
    const size = parseInt(sizeField, 8);
    assert.ok(size > 0 && size <= 1024 * 1024 && offset + 512 + size <= tar.length);
    files.set(name, tar.subarray(offset + 512, offset + 512 + size));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  assert.ok(tar.subarray(offset).every(byte => byte === 0));
  assert.equal(files.size, 5);
  return files;
}

test('independent deterministic archive and prebuilt npm wrapper preserve the host contract', async () => {
  const temp = await mkdtemp(join(await realpath(tmpdir()), 'stock-package-test-'));
  try {
    const repo = join(temp, 'standalone');
    await mkdir(repo);
    // No app checkout paths: even the helper and its sole dependency come from this repository.
    for (const name of ['scripts', 'vendor', 'node_modules/fflate', 'manifest.json', 'package.json', 'main.js',
      'stock-quotes.js', 'README.md', 'LICENSE', 'NOTICE', 'info.md']) {
      await mkdir(dirname(join(repo, name)), { recursive: true });
      await cp(join(ROOT, name), join(repo, name), { recursive: true });
    }
    run(process.execPath, ['scripts/package.mjs'], repo);
    const archive = await readFile(join(repo, 'dist/stock-quotes.zdx'));
    run(process.execPath, ['scripts/package.mjs'], repo);
    assert.deepEqual(await readFile(join(repo, 'dist/stock-quotes.zdx')), archive);
    const files = unzipSync(archive);
    assert.deepEqual(Object.keys(files).sort(), runtimeNames);
    const manifest = json(files['manifest.json']);
    validateManifest(manifest);
    assert.equal(manifest.id, 'stock-quotes');
    assert.equal(manifest.version, '0.1.1');
    assert.equal(manifest.protocolVersion, 1);
    const metadata = json(files['package.json']);
    assert.equal(metadata.name, '@zdeck/plugin-stock-quotes');
    assert.equal(metadata.version, manifest.version);
    assert.deepEqual(metadata.dependencies, { '@zdeck/plugin-sdk': '0.1.0' });
    assert.equal(metadata.scripts, undefined);
    for (const name of sdkNames) {
      const bytes = await readFile(join(repo, 'vendor/plugin-sdk', name));
      assert.deepEqual(Buffer.from(files[`node_modules/@zdeck/plugin-sdk/${name}`]), bytes);
      const sha = createHash('sha256').update(bytes).digest('hex');
      assert.ok(text(await readFile(join(repo, 'NOTICE'))).includes(`${sha}  ${name}`), 'SDK provenance hash');
    }
    const extracted = join(temp, 'stock-quotes');
    for (const [name, bytes] of Object.entries(files)) {
      const target = join(extracted, name);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
      const stat = await lstat(target);
      assert.ok(stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1);
    }
    const resolved = run(process.execPath, ['--input-type=module', '-e', "console.log(import.meta.resolve('@zdeck/plugin-sdk'))"], extracted).trim();
    assert.equal(fileURLToPath(resolved), join(extracted, 'node_modules/@zdeck/plugin-sdk/index.js'));
    const response = json(Buffer.from(run(process.execPath, ['main.js'], extracted,
      '{"protocolVersion":1,"id":"d1","type":"describe"}\n')));
    assert.deepEqual(response.manifest, manifest);

    const packed = JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], repo))[0];
    const wrapper = npmFiles(await readFile(join(temp, packed.filename)));
    assert.deepEqual(wrapper.get('package/dist/stock-quotes.zdx'), archive);
    assert.deepEqual(wrapper.get('package/info.md'), await readFile(join(repo, 'info.md')));
    const npm = json(wrapper.get('package/package.json'));
    assert.equal(npm.name, '@zdeck/plugin-stock-quotes');
    assert.equal(npm.version, manifest.version);
    assert.ok(npm.keywords.includes('zdeck-plugin'));
    for (const key of ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundledDependencies']) assert.equal(npm[key], undefined);
    assert.deepEqual(Object.keys(npm.scripts).sort(), ['build', 'test']);
    assert.deepEqual(npm.files, ['dist/stock-quotes.zdx', 'info.md', 'LICENSE']);

    // The copied generic helper alone retains ZIP safety behavior.
    const output = join(temp, 'safety.zdx');
    await symlink(join(extracted, 'main.js'), join(extracted, 'linked.js'));
    await assert.rejects(packageZdx(extracted, output), /symlinks/);
    await rm(join(extracted, 'linked.js'));
    await writeFile(join(extracted, 'MAIN.py'), 'reserved path case');
    await assert.rejects(packageZdx(extracted, output), /nonportable|case-ambiguous/);
    await rm(join(extracted, 'MAIN.py'));
    await writeFile(join(extracted, 'con.txt'), 'reserved');
    await assert.rejects(packageZdx(extracted, output), /nonportable/);
    const changed = json(await readFile(join(repo, 'manifest.json')));
    changed.version = '0.1.0';
    await writeFile(join(repo, 'manifest.json'), JSON.stringify(changed));
    const failed = spawnSync(process.execPath, ['scripts/package.mjs'], { cwd: repo, encoding: 'utf8' });
    assert.notEqual(failed.status, 0);
    assert.match(failed.stderr, /identity\/version/);
    assert.deepEqual(await readFile(join(repo, 'dist/stock-quotes.zdx')), archive);
  } finally { await rm(temp, { recursive: true, force: true }); }
});
