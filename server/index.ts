import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createApp, lanAddress, listen } from './app.ts';

const root = join(import.meta.dirname, '..', 'dist');
if (!existsSync(join(root, 'index.html'))) {
  console.error('The pages are not built yet. Run: npm install && npm run build');
  process.exit(1);
}

const port = await listen(
  createApp(root),
  Array.from({ length: 11 }, (_, i) => 8026 + i),
);
const tv = `http://localhost:${port}`;

console.log(`
  The party server is running. Keep this window open.

  TV / laptop:  ${tv}
  Phones:       http://${await lanAddress()}:${port}

  Press Control + C to stop.
`);

if (!process.argv.includes('--no-open')) {
  const openers: Partial<Record<NodeJS.Platform, [string, string[]]>> = {
    darwin: ['open', [tv]],
    win32: ['cmd', ['/c', 'start', '', tv]],
  };
  const [command, args] = openers[process.platform] ?? ['xdg-open', [tv]];
  // If no browser can be opened, the address above is enough.
  spawn(command, args, { stdio: 'ignore', detached: true })
    .on('error', () => {})
    .unref();
}
