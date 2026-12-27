import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
let child, base;
before(async () => {
  execFileSync(process.execPath, ['build.mjs']);
  const probe = createServer();
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error('Server did not start')),
      5000,
    );
    child.once('error', (e) => {
      clearTimeout(timeout);
      reject(e);
    });
    child.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Server exited ${code}`));
    });
    child.stdout.on('data', () => {
      clearTimeout(timeout);
      resolve();
    });
  });
});
after(async () => {
  if (child?.exitCode === null) {
    child.kill('SIGTERM');
    await new Promise((resolve) => child.once('exit', resolve));
  }
});
test('health endpoint', async () => {
  const r = await fetch(base + '/healthz');
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'ok\n');
});
test('source HTML is served unchanged', async () => {
  const r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.equal(await r.text(), await readFile('src/index.html', 'utf8'));
});
test('QR library is served unchanged', async () => {
  const r = await fetch(base + '/jsqr.js');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /javascript/);
  assert.equal(await r.text(), await readFile('src/jsQR.js', 'utf8'));
});
test('invalid card returns 404 without upstream calls', async () => {
  const r = await fetch(base + '/api/resolve?id=invalid');
  assert.equal(r.status, 404);
  assert.deepEqual(await r.json(), { error: 'Card not found' });
});
test('unknown route returns 404', async () => {
  assert.equal((await fetch(base + '/missing')).status, 404);
});
test('unsupported method returns 405', async () => {
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
});
test('HEAD returns an empty body', async () => {
  const r = await fetch(base + '/', { method: 'HEAD' });
  assert.equal(r.status, 200);
  assert.equal(await r.text(), '');
});
test('the built page can load its stylesheet and complete module graph', async () => {
  const html = await (await fetch(base)).text();
  const stylesheet = html.match(/href="(\/styles\.css)"/)[1];
  const entry = html.match(/type="module" src="([^"]+)"/)[1];
  const visited = new Set();
  async function checkAsset(route, contentType) {
    if (visited.has(route)) return;
    visited.add(route);
    const response = await fetch(new URL(route, base));
    assert.equal(response.status, 200, route);
    assert.match(response.headers.get('content-type'), contentType, route);
    const source = await response.text();
    assert.equal(source, await readFile('src' + route, 'utf8'), route);
    for (const [, relative] of source.matchAll(/from ['"](\.\/[^'"]+)['"]/g)) {
      await checkAsset(
        new URL(relative, base + route).pathname,
        /text\/javascript/,
      );
    }
  }
  await checkAsset(stylesheet, /text\/css/);
  await checkAsset(entry, /text\/javascript/);
});
