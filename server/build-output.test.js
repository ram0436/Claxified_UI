'use strict';

/**
 * Checks the finished production build (run `npm run build` first).
 * Usage: npm run test:build
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { createServer } = require('./server');

const root = path.resolve(
  __dirname,
  '..',
  process.env.BUILD_DIR || 'dist/claxified',
);
const SITEMAP_LINE = 'Sitemap: https://claxified.com/sitemap.xml';

let server;
let origin;

before(async () => {
  server = createServer({ root });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('robots.txt sits beside index.html', () => {
  assert.ok(fs.existsSync(path.join(root, 'index.html')));
  assert.ok(fs.existsSync(path.join(root, 'robots.txt')));
});

test('robots.txt is served as plain text and blocks nothing', async () => {
  const response = await fetch(`${origin}/robots.txt`);
  const lines = (await response.text()).split(/\r?\n/);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/plain/);
  assert.deepEqual(
    lines.filter((line) => /^sitemap:/i.test(line)),
    [SITEMAP_LINE],
  );
  assert.deepEqual(
    lines.filter((line) => /^disallow:\s*\S/i.test(line)),
    [],
  );
});

test('index.html declares no fixed canonical and no www canonical host', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /rel="?canonical/i);
  assert.match(html, /name="robots" content="index, follow"/);
});

test('app routes and scripts are served from the build', async () => {
  for (const url of ['/', '/news', '/no-such-page']) {
    const response = await fetch(origin + url);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    assert.match(await response.text(), /<app-root/);
  }
  const main = fs.readdirSync(root).find((name) => /^main\..*\.js$/.test(name));
  const script = await fetch(`${origin}/${main}`);
  assert.match(script.headers.get('content-type'), /javascript/);
});
