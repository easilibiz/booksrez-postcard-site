import { createReadStream, statSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const templateFile = new URL('./BooksRez QR Landing Preview.html', import.meta.url);
const videoFile = new URL('./booksrez-customer-intro-review.mp4', import.meta.url);

export const campaigns = new Map([
  ['/new-york', {
    id: 'ny-2-4-llcs',
    market: 'New York',
    intro: 'A supply run for rentals in Brooklyn and Queens can end with a single receipt, even when the properties sit in separate LLCs. BooksRez sorts out each share and gives your CPA a separate set of books for each LLC.',
    example: 'Say a $240 hardware-store receipt includes $160 in supplies for a Brooklyn rental and $80 for a Queens rental. BooksRez records each share in the books of the LLC that owns that rental.',
  }],
  ['/new-jersey', {
    id: 'nj-2-4-llcs',
    market: 'New Jersey',
    intro: 'Your rentals may be in different New Jersey towns, but a supply run can cover more than one property. BooksRez sorts out what belongs to each rental and gives your CPA a separate set of books for each LLC.',
    example: 'Say one $240 receipt covers $160 in supplies for a Newark rental and $80 for a Jersey City rental. BooksRez records each share in the books of the LLC that owns that rental.',
  }],
  ['/chicago', {
    id: 'chi-2-4-llcs',
    market: 'Chicago',
    intro: 'One repair run can cover a rental in Chicago and another in the suburbs. BooksRez sorts out what belongs to each property and gives your CPA a separate set of books for each LLC.',
    example: 'Say a $240 hardware-store receipt includes $160 in supplies for a Chicago two-flat and $80 for a suburban rental. BooksRez records each share in the books of the LLC that owns that rental.',
  }],
]);

export function renderLandingPage(template, campaign) {
  if (!campaign) return template;

  const { id, market, intro, example } = campaign;
  return template
    .replace('content="2-4-llcs"', `content="${id}"`)
    .replace('<title>BooksRez | Bookkeeping for 2–4 LLCs</title>', `<title>BooksRez | ${market} Bookkeeping for 2–4 LLCs</title>`)
    .replace('<span id="campaign-market">New York</span>', `<span id="campaign-market">${market}</span>`)
    .replace('Private review · Campaign for owners with 2–4 LLCs', `Private review · ${market} campaign for owners with 2–4 LLCs`)
    .replace('Real estate bookkeeping for owners with 2–4 LLCs', `For ${market} real estate investors with 2–4 LLCs`)
    .replace(/(<p id="campaign-intro">)[^<]*(<\/p>)/, (_, open, close) => `${open}${intro}${close}`)
    .replace(/(<p id="campaign-example" class="example">)[^<]*(<\/p>)/, (_, open, close) => `${open}${example}${close}`);
}

export function serveVideo(request, response) {
  const { size } = statSync(videoFile);
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
    return;
  }

  const headers = {
    'Content-Type': 'video/mp4',
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  if (range) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  response.writeHead(range ? 206 : 200, headers);
  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  const stream = createReadStream(videoFile, { start, end });
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}

async function exportPreview() {
  const output = new URL('./artifacts/booksrez-vercel-preview/', import.meta.url);
  const template = await readFile(templateFile, 'utf8');
  await mkdir(output, { recursive: true });
  await copyFile(videoFile, new URL('booksrez-customer-intro-review.mp4', output));

  const index = template.replace('</header>', `</header>
    <section aria-label="Campaign previews">
      <h2>Choose a campaign</h2>
      <ul>${[...campaigns].map(([route, c]) => `<li><a href=".${route}.html">${c.market}</a></li>`).join('')}</ul>
    </section>`);
  await writeFile(new URL('index.html', output), index);
  for (const [route, campaign] of campaigns) {
    await writeFile(new URL(`.${route}.html`, output), renderLandingPage(template, campaign));
  }
  console.log('Exported three campaign pages and the video to artifacts/booksrez-vercel-preview.');
}

async function handlePreviewRequest(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const path = new URL(request.url, 'http://127.0.0.1').pathname;
  if (path === '/booksrez-customer-intro-review.mp4') {
    serveVideo(request, response);
    return;
  }
  const campaign = campaigns.get(path);
  if (path !== '/' && !campaign) {
    const canonical = path.slice(0, -1);
    if (path.endsWith('/') && campaigns.has(canonical)) {
      response.writeHead(308, { Location: canonical }).end();
      return;
    }
    response.writeHead(404).end();
    return;
  }

  try {
    const page = renderLandingPage(await readFile(templateFile, 'utf8'), campaign);
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(page),
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : page);
  } catch (error) {
    console.error(error);
    response.writeHead(500).end('The preview could not load.');
  }
}

if (process.argv.includes('--export')) {
  await exportPreview();
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createServer(handlePreviewRequest).listen(47831, '127.0.0.1', () => {
    console.log('BooksRez preview at http://127.0.0.1:47831/');
  });
}
