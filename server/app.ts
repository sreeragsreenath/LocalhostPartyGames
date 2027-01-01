import { createSocket } from 'node:dgram';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

const HOST_LIMIT = 2_000_000;
const PHONE_LIMIT = 32_000;
const QUEUE_LIMIT = 2000;

/** The address of this computer on the Wi-Fi. Worked out on each call, so changing networks just works. */
export async function lanAddress(): Promise<string> {
  const viaRoute = await new Promise<string | undefined>((resolve) => {
    // Connecting a UDP socket sends nothing. It only asks which address would be used.
    const socket = createSocket('udp4');
    const done = (address?: string) => {
      socket.close();
      resolve(address);
    };
    socket.once('error', () => done());
    socket.connect(53, '8.8.8.8', () => done(socket.address().address));
  });
  if (viaRoute && viaRoute !== '0.0.0.0') return viaRoute;
  const addresses = Object.values(networkInterfaces()).flatMap((list) => list ?? []);
  return addresses.find((a) => a.family === 'IPv4' && !a.internal)?.address ?? '127.0.0.1';
}

/** True when the request comes from the computer that runs the server. */
function isLocal(req: IncomingMessage): boolean {
  const from = req.socket.remoteAddress ?? '';
  return /^(::ffff:)?127\./.test(from) || from === '::1' || from === req.socket.localAddress;
}

function send(res: ServerResponse, status: number, body: string | Buffer, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

async function readBody(req: IncomingMessage, limit: number): Promise<string | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Serves the built pages in `root` and passes messages between the phones and the TV page. */
export function createApp(root: string): Server {
  let everyone = '{}';
  let states = new Map<string, string>();
  let queue: { id: string; message: unknown }[] = [];

  async function api(req: IncomingMessage, res: ServerResponse, url: URL, local: boolean) {
    if (req.method === 'GET' && url.pathname === '/api/address') {
      return send(res, 200, `${await lanAddress()}:${req.socket.localPort}`);
    }
    if (req.method !== 'POST') return send(res, 404, 'Not found');

    if (url.pathname === '/api/host') {
      if (!local) return send(res, 403, 'Only the TV computer can do that');
      const body = await readBody(req, HOST_LIMIT);
      if (body === null) return send(res, 413, 'Too large');
      const update = parseObject(body);
      if (!update) return send(res, 400, 'Bad request');
      everyone = JSON.stringify(update.everyone ?? {});
      states = new Map(Object.entries(update.phones ?? {}).map(([id, state]) => [id, JSON.stringify(state)]));
      const messages = queue;
      queue = [];
      return send(res, 200, JSON.stringify(messages), 'application/json');
    }

    const id = url.searchParams.get('id') ?? '';
    if (url.pathname === '/api/phone' && /^[\w-]{1,40}$/.test(id)) {
      const body = await readBody(req, PHONE_LIMIT);
      if (body === null) return send(res, 413, 'Too large');
      const message = parseObject(body);
      if (!message) return send(res, 400, 'Bad request');
      // An empty message still tells the TV page that this phone is here.
      if (queue.length < QUEUE_LIMIT) queue.push({ id, message });
      return send(res, 200, states.get(id) ?? everyone, 'application/json');
    }
    return send(res, 404, 'Not found');
  }

  async function page(res: ServerResponse, path: string, local: boolean) {
    let file = path === '/' ? 'index.html' : path === '/phone' ? 'phone.html' : path.slice(1);
    // Other devices only ever get the phone page and its icons, so the answers stay on the TV computer.
    if (!local && !/^(assets\/phone-[\w-]+\.(js|css)|icon\.svg|touch-icon\.png)$/.test(file)) {
      if (extname(file) && file !== 'index.html' && file !== 'phone.html') return send(res, 404, 'Not found');
      file = 'phone.html';
    }
    const full = normalize(join(root, file));
    const type = TYPES[extname(full)];
    if (!type || !full.startsWith(normalize(root) + sep)) return send(res, 404, 'Not found');
    try {
      send(res, 200, await readFile(full), type);
    } catch {
      send(res, 404, 'Not found');
    }
  }

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const local = isLocal(req);
      if (url.pathname.startsWith('/api/')) await api(req, res, url, local);
      else if (req.method === 'GET' || req.method === 'HEAD') await page(res, decodeURIComponent(url.pathname), local);
      else send(res, 405, 'Method not allowed');
    } catch {
      if (!res.headersSent) send(res, 400, 'Bad request');
    }
  });
}

/** Listens on the first free port in the range. */
export async function listen(app: Server, ports: number[], host = '0.0.0.0'): Promise<number> {
  for (const port of ports) {
    const ok = await new Promise<boolean>((resolve, reject) => {
      const failed = (error: NodeJS.ErrnoException) => {
        app.off('listening', ready);
        if (error.code === 'EADDRINUSE') resolve(false);
        else reject(error);
      };
      const ready = () => {
        app.off('error', failed);
        resolve(true);
      };
      app.once('error', failed);
      app.once('listening', ready);
      app.listen(port, host);
    });
    const address = app.address();
    if (ok && address && typeof address === 'object') return address.port;
  }
  throw new Error(`Ports ${ports[0]} to ${ports.at(-1)} are all in use.`);
}
