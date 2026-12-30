import assert from 'node:assert/strict';
import test from 'node:test';
import { checkLive, release } from '../scripts/check-live.mjs';

const origin = 'https://blog.proveailab.dev';
const path = '/posts/newest/';
const image = '/images/newest/chart.svg';
const canonical = url => `<link rel="canonical" href="${origin}${url}">`;
const files = {
  '/': `${canonical('/')}<a href="${path}">Newest</a>`,
  '/rss.xml': `<rss><item><link>${origin}${path}</link><guid isPermaLink="false">post:newest</guid></item></rss>`,
  '/sitemap.xml': `<urlset><url><loc>${origin}${path}</loc></url></urlset>`,
  [path]: `${canonical(path)}<article><h1>Newest</h1><img src="${image}"></article>`,
  [image]: '<svg/>',
};
const read = url => Buffer.from(files[url.replace(/index\.html$/, '')]);
const expected = release(read);

function serve(overrides = {}) {
  return async (url, options) => {
    assert.equal(new URL(url).origin, origin);
    assert.equal(options.redirect, 'error');
    const key = new URL(url).pathname;
    return overrides[key] ?? new Response(files[key], {
      headers: { 'content-type': key === image ? 'image/svg+xml' : 'text/html' },
    });
  };
}

test('live check matches the local feed, sitemap, latest article and image', async () => {
  await checkLive(expected, serve());
});

test('release requires a stable GUID for the latest post', () => {
  assert.throws(() => release(url => url === '/rss.xml' ? '<rss/>' : read(url)), /stable post ID/);
});

for (const [url, response, error] of [
  [path, new Response('', { status: 404 }), /HTTP 404/],
  ['/', new Response(canonical('/')), /missing from homepage/],
  [path, new Response(files[path].replace(origin, 'https://old.example')), /canonical/],
  ['/rss.xml', new Response(files['/rss.xml'].replace('post:newest', 'post:old')), /RSS/],
  ['/sitemap.xml', new Response('<urlset/>'), /sitemap/],
  [path, new Response(files[path].replace('Newest', 'Older draft')), /Stale article/],
  [image, new Response('<html/>'), /Not an image/],
  [image, new Response('<svg>old</svg>', { headers: { 'content-type': 'image/svg+xml' } }), /Stale image/],
]) {
  test(`live check rejects ${error.source}`, async () => {
    await assert.rejects(checkLive(expected, serve({ [url]: response })), error);
  });
}
