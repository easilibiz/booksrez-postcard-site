import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { campaigns, renderLandingPage, serveVideo } from './booksrez-campaign-preview.mjs';

const port = Number(process.env.PORT ?? 47832);
const appVersion = '1.0.1';
const reviewUrl = `http://127.0.0.1:${port}`;
const publicHost = process.env.PUBLIC_HOST ?? 'go.booksrez.com';
const allowedHosts = new Set([`127.0.0.1:${port}`, publicHost]);
const allowedOrigins = new Set([reviewUrl, `http://${publicHost}`, `https://${publicHost}`]);
const reviewCodes = [
  ['ny-sample-a', '/new-york', 'New York · Sample A'],
  ['ny-sample-b', '/new-york', 'New York · Sample B'],
  ['nj-sample-a', '/new-jersey', 'New Jersey · Sample A'],
  ['chi-sample-a', '/chicago', 'Chicago · Sample A'],
];
const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
const db = new DatabaseSync(join(process.env.STATE_DIRECTORY, 'preview.sqlite'));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS postcards (
    id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, market_path TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY, postcard_id TEXT NOT NULL REFERENCES postcards(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('scan', 'evaluation')),
    name TEXT, email TEXT, llc_count TEXT,
    occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);
const seed = db.prepare('INSERT OR IGNORE INTO postcards (id, token_hash, market_path) VALUES (?, ?, ?)');
for (const [token, route] of reviewCodes) seed.run(token, tokenHash(token), route);
const findCard = db.prepare('SELECT id, market_path FROM postcards WHERE token_hash = ?');
const trackScan = db.prepare("INSERT INTO activity (postcard_id, event_type) VALUES (?, 'scan')");
const saveLead = db.prepare("INSERT INTO activity (postcard_id, event_type, name, email, llc_count) VALUES (?, 'evaluation', ?, ?, ?)");
const counts = db.prepare(`
  SELECT p.id, SUM(CASE WHEN a.event_type = 'scan' THEN 1 ELSE 0 END) AS scans,
    SUM(CASE WHEN a.event_type = 'evaluation' THEN 1 ELSE 0 END) AS evaluations
  FROM postcards AS p LEFT JOIN activity AS a ON a.postcard_id = p.id GROUP BY p.id
`);

const template = await readFile(new URL('./BooksRez QR Landing Preview.html', import.meta.url), 'utf8');
const escape = (s) => s.replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);

function send(response, method, status, body, type = 'text/html; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  response.end(method === 'HEAD' ? undefined : body);
}

function reviewHome() {
  const totals = new Map(counts.all().map((card) => [card.id, card]));
  const cards = reviewCodes.map(([token, , name]) => {
    const { scans, evaluations } = totals.get(token);
    return `<li><h2>${name}</h2><a href="/r/${token}"><img src="/qr/${token}.svg" alt="Open ${name} QR destination" width="120" height="120"></a><p>${scans} scans · ${evaluations} evaluations</p></li>`;
  }).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="booksrez-version" content="${appVersion}"><title>BooksRez private preview version ${appVersion}</title><style>body{margin:32px auto;padding:0 20px;max-width:740px;color:#182420;background:#f7f6f1;font:16px/1.5 system-ui}ul{list-style:none;padding:0;display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}li{border:1px solid #d7dfd5;padding:16px}h2{font-size:18px;margin:0 0 10px}img{display:block}</style><main><h1>BooksRez private preview version ${appVersion}</h1><p>Owners with 2–4 LLCs. Open a sample postcard to review its campaign page and submit a test evaluation with an email ending in <code>@example.test</code>.</p><ul>${cards}</ul></main></html>`;
}

function reviewPage(card, token, message, submitted = false) {
  const landing = renderLandingPage(template, campaigns.get(card.market_path));
  const form = `<form class="fields" action="/r/${token}/evaluation" method="post">
    <label>Name<input name="name" maxlength="120" required placeholder="Test name"></label>
    <label>Email<input name="email" maxlength="160" required type="email" placeholder="review@example.test"></label>
    <label>How many LLCs are in your portfolio?<select name="llc_count" required>
      <option value="" selected disabled>Select the number of LLCs</option>
      <option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5_or_more">5 or more</option>
    </select></label><p>Preview only. Use a test email ending in @example.test.</p>
    <button class="cta" type="submit">Request my evaluation</button></form>`;
  const notice = message ? `<p role="${submitted ? 'status' : 'alert'}">${escape(message)}</p>` : '';
  return landing
    .replaceAll('"booksrez-customer-intro-review.mp4"', '"/booksrez-customer-intro-review.mp4"')
    .replace(/<div class="fields">[\s\S]*?<\/div>/, () => notice + (submitted ? '' : form));
}

async function readForm(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) return null;
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

async function handler(request, response) {
  try {
    const { method } = request;
    const url = new URL(request.url, reviewUrl);
    if (url.origin !== reviewUrl || !allowedHosts.has(request.headers.host) ||
        (request.headers.origin && !allowedOrigins.has(request.headers.origin))) {
      return send(response, method, 403, 'Forbidden', 'text/plain; charset=utf-8');
    }

    if (method === 'GET' || method === 'HEAD') {
      if (url.pathname === '/') return send(response, method, 200, reviewHome());
      if (url.pathname === '/booksrez-customer-intro-review.mp4') return serveVideo(request, response);
      const qr = /^\/qr\/([a-z-]+)\.svg$/.exec(url.pathname);
      if (qr && findCard.get(tokenHash(qr[1]))) {
        const svg = await readFile(new URL(`./qr/${qr[1]}.svg`, import.meta.url), 'utf8');
        return send(response, method, 200, svg, 'image/svg+xml');
      }
    }

    const match = /^\/r\/([a-z-]+)(\/evaluation)?$/.exec(url.pathname);
    const card = match && findCard.get(tokenHash(match[1]));
    if (!card) return send(response, method, 404, 'Preview postcard not found', 'text/plain; charset=utf-8');
    const [, token, evaluation] = match;
    if (!evaluation && (method === 'GET' || method === 'HEAD')) {
      if (method === 'GET') trackScan.run(card.id);
      return send(response, method, 200, reviewPage(card, token));
    }
    if (evaluation && method === 'POST' && request.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
      const form = await readForm(request);
      const name = form?.get('name')?.trim() ?? '';
      const email = form?.get('email')?.trim().toLowerCase() ?? '';
      const count = form?.get('llc_count') ?? '';
      if (!name || name.length > 120 || email.length > 160 || !/^[a-z0-9._+-]+@example\.test$/.test(email) || !['1','2','3','4','5_or_more'].includes(count)) {
        return send(response, method, 422, reviewPage(card, token, 'Enter a test name, an @example.test email, and the number of LLCs.'));
      }
      saveLead.run(card.id, name, email, count);
      return send(response, method, 200, reviewPage(card, token, 'Test evaluation saved. You can see it in the preview activity totals.', true));
    }
    return send(response, method, 405, 'Method not allowed', 'text/plain; charset=utf-8');
  } catch (error) {
    console.error(error.message);
    if (response.headersSent) response.destroy();
    else send(response, request.method, 500, 'The preview could not complete this request.', 'text/plain; charset=utf-8');
  }
}

createServer(handler).listen(port, '127.0.0.1', () => console.log(`BooksRez preview version ${appVersion} listening on ${reviewUrl}`));
