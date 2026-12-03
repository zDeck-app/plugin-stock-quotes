// Offline staging only: never installs dependencies or evaluates plugin code.
import { lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageZdx } from './package-zdx.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
async function sourceFile(name) {
  const path = join(ROOT, name);
  for (let current = path; current !== dirname(ROOT); current = dirname(current)) {
    const info = await lstat(current);
    if (info.isSymbolicLink() || (current === path ? !info.isFile() : !info.isDirectory())) {
      throw new Error('Source must contain only regular files and real directories.');
    }
  }
  return readFile(path);
}

export async function packageStockQuotes() {
  const metadata = JSON.parse(await sourceFile('package.json'));
  const manifest = JSON.parse(await sourceFile('manifest.json'));
  if (manifest.id !== 'stock-quotes' || manifest.version !== metadata.version || manifest.protocolVersion !== 1) {
    throw new Error('Package and manifest identity/version must agree.');
  }
  const sdk = JSON.parse(await sourceFile('vendor/plugin-sdk/package.json'));
  const files = new Map();
  for (const name of ['manifest.json', 'main.js', 'stock-quotes.js', 'README.md', 'LICENSE', 'NOTICE']) {
    files.set(name, await sourceFile(name));
  }
  const { name, version, type, license, engines } = metadata;
  files.set('package.json', Buffer.from(JSON.stringify({ name, version, private: true, type, license, engines,
    dependencies: { '@zdeck/plugin-sdk': sdk.version } }, null, 2) + '\n'));
  for (const name of ['index.js', 'index.d.ts', 'package.json', 'LICENSE']) {
    files.set(`node_modules/@zdeck/plugin-sdk/${name}`, await sourceFile(`vendor/plugin-sdk/${name}`));
  }
  const stage = await mkdtemp(join(await realpath(tmpdir()), 'stock-quotes-stage-'));
  try {
    for (const [name, bytes] of files) {
      const target = join(stage, name);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes, { flag: 'wx', mode: 0o644 });
    }
    await mkdir(join(ROOT, 'dist'), { recursive: true });
    return await packageZdx(stage, join(ROOT, 'dist/stock-quotes.zdx'));
  } finally { await rm(stage, { recursive: true, force: true }); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 2) throw new Error('This command takes no arguments.');
    const result = await packageStockQuotes();
    console.log(`${result.path}\nSHA-256 ${result.sha256}\nLocal unsigned package only. Nothing was installed, trusted or enabled.`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
