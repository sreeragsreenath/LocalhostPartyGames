import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request, type Server } from 'node:http';
import { networkInterfaces, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, listen } from '../../server/app.ts';

let app: Server;
let folder: string;
let port: number;
let base: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'party-'));
  const root = join(folder, 'dist');
  await mkdir(join(root, 'assets'), { recursive: true });
  await writeFile(join(folder, 'secret.js'), 'secret');
  await writeFile(join(root, 'index.html'), 'the tv page');
  await writeFile(join(root, 'phone.html'), 'the phone page');
  await writeFile(join(root, 'assets', 'tv-abc.js'), 'answers');
  await writeFile(join(root, 'assets', 'phone-abc.js'), 'phone code');
  await writeFile(join(root, 'icon.svg'), 'icon');
  await writeFile(join(root, 'touch-icon.png'), 'touch icon');
  await writeFile(join(root, 'logo.svg'), 'logo');
  app = createApp(root);
  port = await listen(app, [0], '0.0.0.0');
  base = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  app.closeAllConnections();
  app.close();
  await rm(folder, { recursive: true, force: true });
});

const post = (path: string, body: string) => fetch(base + path, { method: 'POST', body });

/** Sends the path as it is. fetch would tidy up "..". */
const rawGet = (path: string) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    request({ host: '127.0.0.1', port, path }, (response) => {
      let body = '';
      response.on('data', (chunk) => {
        body += chunk;
      });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, body }));
    })
      .on('error', reject)
      .end();
  });

describe('pages', () => {
  it('gives this computer the TV page and its files', async () => {
    expect(await (await fetch(`${base}/`)).text()).toBe('the tv page');
    expect(await (await fetch(`${base}/phone`)).text()).toBe('the phone page');
    expect((await fetch(`${base}/assets/tv-abc.js`)).headers.get('content-type')).toContain('javascript');
    expect((await fetch(`${base}/missing.js`)).status).toBe(404);
  });
  it('never leaves the pages folder', async () => {
    for (const path of [
      '/../secret.js',
      '/%2e%2e/secret.js',
      '/..%2fsecret.js',
      '/assets/../../secret.js',
      '/%00',
      '/%',
    ]) {
      const { status, body } = await rawGet(path);
      expect(body, path).not.toBe('secret');
      expect(status, path).toBeGreaterThanOrEqual(400);
    }
  });
});

describe('messages', () => {
  const state = (text: string) => ({ screen: { kind: 'wait', text } });

  it('passes messages to the TV once, and states to the right phone', async () => {
    await post('/api/phone?id=one', JSON.stringify({ type: 'join', name: 'Zoë' }));
    const update = { everyone: state('all'), phones: { one: state('just you') } };
    expect(await (await post('/api/host', JSON.stringify(update))).json()).toEqual([
      { id: 'one', message: { type: 'join', name: 'Zoë' } },
    ]);
    expect(await (await post('/api/host', JSON.stringify(update))).json()).toEqual([]);
    expect(await (await post('/api/phone?id=one', '{}')).json()).toEqual(state('just you'));
    expect(await (await post('/api/phone?id=two', '{}')).json()).toEqual(state('all'));
  });
  it('refuses bad ids, bad data and large messages', async () => {
    expect((await post('/api/phone?id=../x', '{}')).status).toBe(404);
    expect((await post('/api/phone?id=one', 'not json')).status).toBe(400);
    expect((await post('/api/phone?id=one', '[]')).status).toBe(400);
    expect((await post('/api/phone?id=one', JSON.stringify({ x: 'a'.repeat(40_000) }))).status).toBe(413);
    expect((await post('/api/host', 'null')).status).toBe(400);
  });
  it('gives the address for phones', async () => {
    expect(await (await fetch(`${base}/api/address`)).text()).toMatch(new RegExp(`^\\d+(\\.\\d+){3}:${port}$`));
  });
});

describe('other devices', () => {
  // Another device is stood in for by a request that arrives at one local address from another.
  const lan = Object.values(networkInterfaces())
    .flatMap((list) => list ?? [])
    .find((address) => address.family === 'IPv4' && !address.internal)?.address;

  const fromElsewhere = (path: string, method = 'GET', body = '') =>
    new Promise<{ status: number; body: string }>((resolve, reject) => {
      const fake = { remoteAddress: '192.0.2.7', localAddress: lan ?? '192.0.2.1', localPort: port };
      const hook = (req: { socket: object }) => {
        for (const [key, value] of Object.entries(fake)) Object.defineProperty(req.socket, key, { value });
      };
      app.prependOnceListener('request', hook);
      const call = request({ host: '127.0.0.1', port, path, method, agent: false }, (response) => {
        let text = '';
        response.on('data', (chunk) => {
          text += chunk;
        });
        response.on('end', () => resolve({ status: response.statusCode ?? 0, body: text }));
      });
      call.on('error', reject);
      call.end(body);
    });

  it('get the phone page and nothing that holds the answers', async () => {
    expect((await fromElsewhere('/')).body).toBe('the phone page');
    expect((await fromElsewhere('/index.html')).body).toBe('the phone page');
    expect((await fromElsewhere('/assets/phone-abc.js')).body).toBe('phone code');
    expect((await fromElsewhere('/assets/tv-abc.js')).status).toBe(404);
  });
  it('get the icons for the phone page', async () => {
    expect((await fromElsewhere('/icon.svg')).body).toBe('icon');
    expect((await fromElsewhere('/touch-icon.png')).body).toBe('touch icon');
    expect((await fromElsewhere('/logo.svg')).status).toBe(404);
    expect((await fetch(`${base}/touch-icon.png`)).headers.get('content-type')).toBe('image/png');
  });
  it('cannot act as the TV, but can play', async () => {
    expect((await fromElsewhere('/api/host', 'POST', '{}')).status).toBe(403);
    expect((await fromElsewhere('/api/phone?id=away', 'POST', '{}')).status).toBe(200);
  });
});

describe('ports', () => {
  it('moves on when a port is taken', async () => {
    const second = createApp(folder);
    const used = await listen(second, [port, 0]);
    expect(used).not.toBe(port);
    second.close();
    await expect(listen(createApp(folder), [port])).rejects.toThrow('in use');
  });
});
