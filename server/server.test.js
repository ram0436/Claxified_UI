'use strict';

// Run with: npm run test:server
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { after, before, beforeEach, test } = require('node:test');
const { createServer, addLocationsSitemap, SITEMAP_PATHS } = require('./server');

const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const INDEX_XML = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="${NS}">
  <sitemap>
    <loc>https://claxified.com/sitemaps/businesses.xml</loc>
  </sitemap>
</sitemapindex>`;
const URLSET_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${NS}">
  <url><loc>https://claxified.com/news/article/caf\u00e9</loc></url>
</urlset>`;
const XML = 'application/xml; charset=utf-8';

let api;
let web;
let root;
let base;
let apiRequests;
let reply;

const listen = (server) =>
  new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve(`http://127.0.0.1:${server.address().port}`),
    ),
  );
const get = (url, init) => fetch(base + url, { redirect: 'manual', ...init });

before(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'claxified-web-'));
  fs.writeFileSync(path.join(root, 'index.html'), '<html>angular</html>');
  fs.writeFileSync(path.join(root, 'main.js'), 'main()');
  fs.writeFileSync(path.join(root, 'server.js'), 'private source');
  fs.writeFileSync(path.join(root, '.secret'), 'private file');

  api = http.createServer((req, res) => {
    apiRequests.push({ method: req.method, url: req.url, headers: req.headers });
    reply(req, res);
  });
  const apiOrigin = await listen(api);
  web = createServer({ apiOrigin, root, timeoutMs: 300 });
  base = await listen(web);
});

after(() => {
  web.close();
  api.close();
  api.closeAllConnections();
  fs.rmSync(root, { recursive: true, force: true });
});

beforeEach(() => {
  apiRequests = [];
  reply = (req, res) => {
    res.writeHead(200, { 'Content-Type': XML });
    res.end(req.url === '/sitemap.xml' ? INDEX_XML : URLSET_XML);
  };
});

test('exposes exactly the six required sitemaps', () => {
  assert.deepEqual([...SITEMAP_PATHS].sort(), [
    '/sitemap.xml',
    '/sitemaps/business-locations.xml',
    '/sitemaps/businesses.xml',
    '/sitemaps/classified-ads.xml',
    '/sitemaps/events.xml',
    '/sitemaps/news.xml',
  ]);
});

for (const sitemap of SITEMAP_PATHS) {
  test(`proxies ${sitemap} as XML without a redirect`, async () => {
    const res = await get(sitemap);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('location'), null);
    assert.equal(res.headers.get('content-type'), XML);
    const body = await res.text();
    if (sitemap !== '/sitemap.xml') assert.equal(body, URLSET_XML);
    assert.deepEqual(
      apiRequests.map((r) => [r.method, r.url]),
      [['GET', sitemap]],
    );
  });
}

test('adds business-locations.xml to the index once', async () => {
  const body = await (await get('/sitemap.xml')).text();
  const locs = [...body.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [
    'https://claxified.com/sitemaps/businesses.xml',
    'https://claxified.com/sitemaps/business-locations.xml',
  ]);
  assert.equal(body.match(/<sitemap>/g).length, 2);
  assert.ok(body.endsWith('</sitemapindex>'));
  assert.equal(addLocationsSitemap(body), body);
});

test('answers HEAD using a GET to the API', async () => {
  const res = await get('/sitemaps/news.xml', { method: 'HEAD' });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), XML);
  assert.equal(
    res.headers.get('content-length'),
    String(Buffer.byteLength(URLSET_XML)),
  );
  assert.equal(apiRequests[0].method, 'GET');
});

test('does not forward queries, cookies or credentials', async () => {
  await get('/sitemaps/news.xml?x=1', {
    headers: { Cookie: 'a=b', Authorization: 'Bearer test' },
  });
  assert.equal(apiRequests[0].url, '/sitemaps/news.xml');
  assert.equal(apiRequests[0].headers.cookie, undefined);
  assert.equal(apiRequests[0].headers.authorization, undefined);
});

test('rejects other methods without calling the API', async () => {
  const res = await get('/sitemap.xml', { method: 'POST' });
  assert.equal(res.status, 405);
  assert.equal(apiRequests.length, 0);
});

for (const url of [
  '/sitemaps',
  '/sitemaps/',
  '/sitemaps/unknown.xml',
  '/sitemaps/classified-ads/vehicles.xml',
  '/sitemaps/classified-ads%2Fvehicles.xml',
  '/sitemap_index.xml',
  '/Sitemap.xml',
]) {
  test(`${url} is a 404, not the Angular app`, async () => {
    const res = await get(url);
    assert.equal(res.status, 404);
    assert.doesNotMatch(await res.text(), /angular/);
    assert.equal(apiRequests.length, 0);
  });
}

for (const [status, expected] of [
  [404, 404],
  [429, 429],
  [500, 500],
  [503, 503],
  [302, 502],
  [204, 502],
]) {
  test(`API ${status} becomes ${expected} with no API details`, async () => {
    reply = (req, res) => {
      res.writeHead(status, {
        'Content-Type': XML,
        Location: 'https://internal.example/',
        'Retry-After': '60',
      });
      res.end(status === 204 ? undefined : 'stack trace');
    };
    const res = await get('/sitemap.xml');
    assert.equal(res.status, expected);
    assert.equal(res.headers.get('location'), null);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('retry-after'), '60');
    assert.doesNotMatch(await res.text(), /stack trace/);
  });
}

test('a 200 that is not a sitemap becomes 502', async () => {
  for (const [type, body] of [
    ['text/html', '<html></html>'],
    [XML, '<html></html>'],
    [XML, ''],
  ]) {
    reply = (req, res) => {
      res.writeHead(200, { 'Content-Type': type });
      res.end(body);
    };
    assert.equal((await get('/sitemap.xml')).status, 502);
  }
});

test('API timeout is 504 and a dropped connection is 502', async () => {
  reply = () => {};
  assert.equal((await get('/sitemap.xml')).status, 504);
  reply = (req, res) => {
    res.writeHead(200, { 'Content-Type': XML, 'Content-Length': 9999 });
    res.write(URLSET_XML, () => res.destroy());
  };
  assert.equal((await get('/sitemaps/news.xml')).status, 502);
});

test('serves static files and falls back to index.html for app routes', async () => {
  const js = await get('/main.js?v=1');
  assert.match(js.headers.get('content-type'), /javascript/);
  assert.equal(await js.text(), 'main()');
  for (const url of ['/', '/business/bangalore/a%20b', '/news/article/x.y']) {
    const res = await get(url);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.equal(await res.text(), '<html>angular</html>');
  }
  assert.equal(apiRequests.length, 0);
});

test('never serves its own source, dotfiles or files outside the root', async () => {
  for (const url of ['/server.js', '/.secret', '/%2e%2e%2f%2e%2e%2fetc/passwd']) {
    assert.equal(await (await get(url)).text(), '<html>angular</html>');
  }
  assert.equal((await get('/%zz')).status, 400);
  assert.equal((await get('/%00')).status, 400);
});
