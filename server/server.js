'use strict';

/**
 * Production web server for the Azure App Service (Linux, Node) that hosts
 * claxified.com. Uses Node built-ins only, so nothing has to be installed.
 *
 *  1. Reverse-proxies an exact allow-list of sitemap URLs to the .NET API.
 *  2. Serves the Angular build, falling back to index.html for app routes
 *     (what `pm2 serve --spa` did before this file existed).
 *
 * The deployment workflow copies this file next to index.html. App Service
 * startup command:  pm2 start /home/site/wwwroot/server.js --no-daemon
 */

const fs = require('fs');
const http = require('http');
const https = require('https');
const path = require('path');

const API_ORIGIN =
  'https://claxified-api-czb6bderbcayayfq.southindia-01.azurewebsites.net';

/** Exact public paths forwarded to the same path on the API. Nothing else is. */
const SITEMAP_PATHS = new Set([
  '/sitemap.xml',
  '/sitemaps/businesses.xml',
  '/sitemaps/business-locations.xml',
  '/sitemaps/classified-ads.xml',
  '/sitemaps/news.xml',
  '/sitemaps/events.xml',
]);

/** Sitemap-looking URLs must never fall back to the Angular index.html. */
const SITEMAP_NAMESPACE = /^\/sitemaps?([/._-]|$)/i;

const LOCATIONS_SITEMAP =
  'https://claxified.com/sitemaps/business-locations.xml';

/** Sitemap protocol limit for one uncompressed file. */
const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/vnd.microsoft.icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
};

/**
 * The API's sitemap index leaves out business-locations.xml. Add it until the
 * API lists it itself; once it does, the body passes through untouched.
 */
function addLocationsSitemap(xml) {
  if (xml.includes(LOCATIONS_SITEMAP)) return xml;
  return xml.replace(
    /([ \t]*)<\/sitemapindex>\s*$/,
    `$1  <sitemap>\n$1    <loc>${LOCATIONS_SITEMAP}</loc>\n$1  </sitemap>\n$1</sitemapindex>`,
  );
}

function sendError(req, res, status, message, headers = {}) {
  const body = `${message}\n`;
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

/** GETs a sitemap from the API. Rejects with { timedOut: true } on timeout. */
function fetchSitemap(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'http:' ? http : https;
    // The API answers HEAD with 405, so always GET. No visitor headers
    // (cookies, authorization) are forwarded.
    const request = client.get(
      url,
      { headers: { Accept: 'application/xml', 'User-Agent': 'claxified-web' } },
      (response) => {
        const chunks = [];
        let size = 0;
        response.on('data', (chunk) => {
          size += chunk.length;
          if (size > MAX_SITEMAP_BYTES) {
            request.destroy(new Error('sitemap is too large'));
            return;
          }
          chunks.push(chunk);
        });
        response.on('error', fail);
        response.on('end', () => {
          clearTimeout(timer);
          resolve({
            status: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(chunks),
          });
        });
      },
    );
    const timer = setTimeout(() => {
      const error = new Error('timed out');
      error.timedOut = true;
      request.destroy(error);
      reject(error);
    }, timeoutMs);
    request.on('error', fail);

    function fail(error) {
      clearTimeout(timer);
      reject(error);
    }
  });
}

async function proxySitemap(pathname, req, res, options) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendError(req, res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    return;
  }

  let upstream;
  try {
    upstream = await fetchSitemap(
      new URL(pathname, options.apiOrigin),
      options.timeoutMs,
    );
  } catch (error) {
    console.error(`[sitemap] ${pathname}: ${error.message}`);
    if (error.timedOut) sendError(req, res, 504, 'Sitemap request timed out');
    else sendError(req, res, 502, 'Sitemap is temporarily unavailable');
    return;
  }

  const { status, headers } = upstream;
  if (status !== 200) {
    console.error(`[sitemap] ${pathname}: API returned ${status}`);
    // Keep 4xx/5xx as they are. A redirect would expose the API host, and
    // other 2xx codes carry no sitemap, so both count as a bad gateway.
    const retry = headers['retry-after'];
    sendError(
      req,
      res,
      status >= 400 ? status : 502,
      'Sitemap is unavailable',
      retry ? { 'Retry-After': retry } : {},
    );
    return;
  }

  let body = upstream.body;
  const contentType = headers['content-type'] || '';
  const start = body.subarray(0, 1024).toString('utf8');
  if (
    !/^(application|text)\/xml\b/i.test(contentType) ||
    !/<(sitemapindex|urlset)[\s>]/.test(start)
  ) {
    console.error(`[sitemap] ${pathname}: API did not return a sitemap`);
    sendError(req, res, 502, 'Sitemap is temporarily unavailable');
    return;
  }

  if (pathname === '/sitemap.xml') {
    body = Buffer.from(addLocationsSitemap(body.toString('utf8')), 'utf8');
  }

  const responseHeaders = {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
  };
  if (headers['cache-control']) {
    responseHeaders['Cache-Control'] = headers['cache-control'];
  }
  res.writeHead(200, responseHeaders);
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function isFile(file) {
  try {
    return (await fs.promises.stat(file)).isFile();
  } catch {
    return false;
  }
}

async function serveApp(pathname, req, res, options) {
  const root = path.resolve(options.root);
  let file = path.resolve(root, `.${pathname}`);
  const relative = path.relative(root, file);
  const outside = relative.startsWith('..') || path.isAbsolute(relative);
  // Dotfiles and this script sit in the web root but are not public.
  const hidden =
    relative === 'server.js' ||
    relative.split(path.sep).some((part) => part.startsWith('.'));

  if (outside || hidden || !(await isFile(file))) {
    file = path.join(root, 'index.html');
  }

  const stream = fs.createReadStream(file);
  stream.once('open', () => {
    res.writeHead(200, {
      'Content-Type':
        CONTENT_TYPES[path.extname(file).toLowerCase()] ||
        'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
    });
    if (req.method === 'HEAD') {
      stream.destroy();
      res.end();
    } else {
      stream.pipe(res);
    }
  });
  stream.once('error', (error) => {
    console.error(`[static] ${pathname}: ${error.message}`);
    if (res.headersSent) res.destroy();
    else sendError(req, res, 500, 'Internal server error');
  });
  res.once('close', () => stream.destroy());
}

function createServer(overrides = {}) {
  const options = {
    apiOrigin: API_ORIGIN,
    root: __dirname,
    timeoutMs: 30000,
    ...overrides,
  };

  return http.createServer((req, res) => {
    let pathname;
    try {
      // Not new URL(): it would read "//host/x" as a different host.
      pathname = decodeURIComponent(req.url.split(/[?#]/, 1)[0]);
    } catch {
      pathname = null;
    }
    if (!pathname || !pathname.startsWith('/') || pathname.includes('\0')) {
      sendError(req, res, 400, 'Bad request');
      return;
    }

    let handled;
    if (SITEMAP_PATHS.has(pathname)) {
      handled = proxySitemap(pathname, req, res, options);
    } else if (SITEMAP_NAMESPACE.test(pathname)) {
      sendError(req, res, 404, 'Not found');
      return;
    } else {
      handled = serveApp(pathname, req, res, options);
    }
    handled.catch((error) => {
      console.error(`[server] ${pathname}: ${error.message}`);
      if (res.headersSent) res.destroy();
      else sendError(req, res, 500, 'Internal server error');
    });
  });
}

module.exports = { createServer, addLocationsSitemap, SITEMAP_PATHS };

// PM2 loads the script through its own wrapper, so require.main is not this
// module there; pm_id is set in every PM2-managed process.
if (require.main === module || process.env.pm_id !== undefined) {
  const port = Number(process.env.PORT) || 8080;
  createServer().listen(port, '0.0.0.0', () => {
    console.log(`Claxified web server listening on port ${port}`);
  });
}
