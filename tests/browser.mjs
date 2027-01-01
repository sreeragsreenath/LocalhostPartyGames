// Plays through the main screens in headless Chrome. Needs Node 22+ and Chrome, and no packages.
//   node tests/browser.mjs                 run the checks
//   node tests/browser.mjs --screenshots   also refresh the pictures in docs/
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.argv.includes('--screenshots');
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => p && existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME to its path.');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'party-'));
const children = [];
const timers = [];

// Starts a program and resolves with the first match in its output.
function start(cmd, args, pattern, env = {}) {
  const child = spawn(cmd, args, { cwd: root, env: { ...process.env, ...env } });
  children.push(child);
  return new Promise((resolve, reject) => {
    let out = '';
    const read = d => { out += d; const m = out.match(pattern); if (m) resolve(m[1]); };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    child.on('exit', () => reject(new Error(`${cmd} stopped early:\n${out}`)));
    setTimeout(() => reject(new Error(`${cmd} did not start:\n${out}`)), 30000).unref();
  });
}

let ws, seq = 0;
const waiting = new Map(), errors = [];
const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  waiting.set(++seq, { resolve, reject });
  ws.send(JSON.stringify({ id: seq, method, params, sessionId }));
});

async function open(url, width, height, mobile = false) {
  // A separate context gives each device its own local storage.
  const { browserContextId } = await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const size = (w, h, scale = 1) => cdp('Emulation.setDeviceMetricsOverride',
    { width: w, height: h, deviceScaleFactor: scale, mobile }, sessionId);
  await cdp('Runtime.enable', {}, sessionId);
  await cdp('Page.enable', {}, sessionId);
  await size(width, height, mobile ? 2 : 1);
  // Show an example address, so screenshots never contain a real one.
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source:
    `{const f=window.fetch;window.fetch=(u,o)=>u==='ip'?Promise.resolve(new Response('192.168.1.50:8026')):f(u,o)}` }, sessionId);
  await cdp('Page.navigate', { url }, sessionId);
  const run = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (what, expression, ms = 15000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) if (await run(expression).catch(() => false)) return;
    throw new Error(`Timed out waiting for: ${what}\nPage shows: ${await run('document.body.innerText.slice(0,500)')}`);
  };
  const shot = async name => {
    if (!shots) return;
    await sleep(900);
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId);
    writeFileSync(join(root, 'docs', name), Buffer.from(data, 'base64'));
  };
  return { run, until, shot, size };
}

function check(name, ok, detail = '') {
  if (!ok) throw new Error(`FAIL ${name} ${detail}`);
  console.log(`ok   ${name}`);
}

const clickText = t => `[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.includes(${JSON.stringify(t)})).click()`;

async function main() {
  const port = await start('perl', ['server.pl'], /localhost:(\d+)/, { PARTY_TEST: '1' });
  const base = `http://localhost:${port}`;
  const url = await start(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], /listening on (ws:\S+)/);
  ws = new WebSocket(url);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    const w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result); }
  };

  const tv = await open(`${base}/`, 1920, 1080);
  const phone = await open(`${base}/phone`, 390, 844, true);
  const fits = async screen => {
    for (const [w, h] of [[1280, 720], [1920, 1080]]) {
      await tv.size(w, h);
      await sleep(700);
      const over = await tv.run(`(()=>{const m=document.querySelector('main');return Math.max(m.scrollHeight-m.clientHeight,m.scrollWidth-m.clientWidth)})()`);
      check(`${screen} fits ${w}x${h}`, over <= 1, `(${over}px too big)`);
    }
  };

  await phone.until('join form', `!!document.querySelector('input[aria-label="Your name"]')`);
  await phone.run(`(async()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');
    x.fillStyle='#f00';x.fillRect(0,0,100,200);x.fillStyle='#00f';x.fillRect(100,0,100,200);
    const b=await new Promise(r=>c.toBlob(r)),t=new DataTransfer();t.items.add(new File([b],'a.png',{type:'image/png'}));
    window.before=document.querySelector('main .mypic').src;const f=document.getElementById('f');f.files=t.files;f.dispatchEvent(new Event('change'))})()`);
  await phone.until('selfie', `document.querySelector('main .mypic').src!==window.before`);
  const left = await phone.run(`(async()=>{const i=new Image();i.src=document.querySelector('main .mypic').src;await i.decode();
    const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.drawImage(i,0,0);return [...x.getImageData(10,48,1,1).data]})()`);
  check('selfie is mirrored', left[2] > 200 && left[0] < 60, left.join());
  await phone.run(clickText('New face'));
  await phone.run(`document.querySelector('input[aria-label="Your name"]').value='Maya'`);
  await phone.shot('phone-join.png');
  await phone.run(clickText('Join'));
  await tv.until('Maya on the TV', `document.querySelector('#start').innerText.includes('Maya')`);
  check('phone joins and appears on the TV', true);

  // Five simulated phones. They join, and vote for the first answer when asked.
  const state = {};
  let playing = true;
  ['Leo', 'Ana', 'Sam', 'Priya', 'Omar'].forEach((n, i) => timers.push(setInterval(async () => {
    const s = state[i] || {};
    const msg = s.n === null && playing ? { t: 'hi', n } : s.x === 'vote' && s.y < 0 ? { t: 'v', q: s.q, o: 0 } : {};
    try { state[i] = await (await fetch(`${base}/p?id=sim-${i}`, { method: 'POST', body: JSON.stringify(msg) })).json(); } catch {}
  }, 500)));
  await tv.until('all players', `['Leo','Ana','Sam','Priya','Omar'].every(n=>document.querySelector('#start').innerText.includes(n))`);
  check('more players join', true);

  await phone.run(clickText('Change my name'));
  await phone.run(`document.querySelector('input[aria-label="Your name"]').value='Mia'`);
  await phone.run(clickText('Save'));
  await tv.until('new name', `document.querySelector('#start').innerText.includes('Mia')&&!document.querySelector('#start').innerText.includes('Maya')`);
  check('player changes name', true);

  await tv.run(`document.getElementById('sh').click()`);
  await phone.until('team', `/Team (Blue|Red)/.test(document.querySelector('header').innerText)`, 30000);
  await sleep(2500);
  check('teams are shuffled evenly', await tv.run(`[...document.querySelectorAll('#tf>*')].map(t=>['Mia','Leo','Ana','Sam','Priya','Omar'].filter(n=>t.innerText.includes(n)).length).join()`) === '3,3');
  await fits('start page');
  await tv.shot('tv-start.png');

  await tv.run(`document.getElementById('go').click()`);
  await tv.until('game menu', `!document.getElementById('hub').hidden`);
  check('ten games are listed', await tv.run(`document.querySelectorAll('#gs button').length`) === 10);
  await fits('game menu');
  check('menu text stays inside its boxes', await tv.run(`['#cb','#hub .jurl'].every(q=>{const e=document.querySelector(q);
    const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),b=document.querySelector(q==='#cb'?q:'#hub .joinbox').getBoundingClientRect();
    return t.left>=b.left&&t.right<=b.right&&t.top>=b.top&&t.bottom<=b.bottom})`));
  await tv.shot('tv-games.png');

  await tv.run(`[...document.querySelectorAll('#gs button')].find(b=>b.textContent.includes('World tour')).click()`);
  await tv.until('rules', `!document.getElementById('intro').hidden`);
  await fits('rules');
  await tv.run(`document.getElementById('is').click()`);
  await tv.until('question', `!document.getElementById('play').hidden&&document.querySelectorAll('#ops button').length===4`);
  await phone.until('voting', `/Tap your answer/.test(document.querySelector('main').innerText)`, 30000);
  await tv.shot('tv-question.png');
  await phone.shot('phone-vote.png');
  await phone.run(`document.querySelector('main button').click()`);
  await tv.until('result', `!!document.querySelector('#ops .yes')`, 60000);
  check('phones vote and the TV shows the answer', true);
  await fits('question');

  await tv.until('next button', `!document.getElementById('nx').hidden`);
  // Clicks are ignored for a moment while the points are shown, so keep trying.
  await tv.until('game menu again', `document.getElementById('bk').click(),!document.getElementById('hub').hidden`);
  await tv.run(`document.querySelector('[data-go=board]').click()`);
  await tv.until('scoreboard', `!document.getElementById('board').hidden`);
  await fits('scoreboard');

  playing = false;
  await tv.run(`document.querySelector('#hub .rsa').click()`);
  check('reset needs a second tap', await tv.run(`document.querySelector('#hub .rsa').textContent`) === 'Tap again to erase everything');
  await tv.run(`document.querySelector('#hub .rsa').click()`);
  await tv.until('start page', `!document.getElementById('start').hidden`);
  await phone.until('join form after reset', `!!document.querySelector('input[aria-label="Your name"]')`);
  check('reset clears the players', !await tv.run(`/\\b(Mia|Leo|Ana|Sam|Priya|Omar)\\b/.test(document.querySelector('#start').innerText)`));
  check('no page errors', !errors.length, errors.join('\n'));
  console.log('All browser checks passed');
}

let failed = 0;
try { await main(); } catch (e) { console.error(e.message); failed = 1; }
timers.forEach(clearInterval);
children.forEach(c => { c.removeAllListeners('exit'); c.kill(); });
await sleep(500);
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
process.exit(failed);
