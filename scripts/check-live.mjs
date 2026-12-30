import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const origin = `https://${readFileSync(new URL('../public/CNAME', import.meta.url), 'utf8').trim()}`;

// Use the release build, not the live feed, to decide which article must be visible.
export function release(read = path => readFileSync(`dist${path}`)) {
  const rss = read('/rss.xml').toString().trim();
  const sitemap = read('/sitemap.xml').toString().trim();
  const first = rss.match(/<item>([\s\S]*?)<\/item>/)?.[1];
  const id = first?.match(/<guid isPermaLink="false">post:([a-z0-9-]+)<\/guid>/)?.[1];
  assert(id, 'Missing stable post ID in the first built RSS item');
  const path = `/posts/${id}/`;
  assert(first.includes(`<link>${origin}${path}</link>`), 'Unexpected built RSS link');
  assert(sitemap.includes(`<loc>${origin}${path}</loc>`), 'Missing built sitemap entry');
  const html = read(path + 'index.html').toString();
  const image = html.match(/<img\b[^>]*\bsrc="(\/images\/[\w./-]+)"/)?.[1];
  return { rss, sitemap, path, body: articleBody(html), image, bytes: image && read(image) };
}

function articleBody(html) {
  // Comments have deployment-specific configuration and are not part of the post.
  const body = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert(body, 'Missing article');
  return body.split('<section aria-label="댓글"')[0].replaceAll('\r\n', '\n').trim();
}

export async function checkLive(expected, request = fetch) {
  async function get(path) {
    const response = await request(origin + path, {
      redirect: 'error', signal: AbortSignal.timeout(15_000), cache: 'no-store',
    });
    assert(response.status === 200, `${path} returned HTTP ${response.status}`);
    return response;
  }
  const { path, image } = expected;
  async function text(url) {
    const response = await get(url);
    return (await response.text()).trim();
  }
  const [home, rss, sitemap, article] = await Promise.all(['/', '/rss.xml', '/sitemap.xml', path].map(text));
  assert(home.includes(`href="${path}"`), 'Latest post missing from homepage');
  for (const [url, html] of [['/', home], [path, article]]) {
    assert(html.includes(`<link rel="canonical" href="${origin}${url}"`), `Wrong canonical on ${url}`);
  }
  assert(rss === expected.rss, 'Live RSS differs from the release build');
  assert(sitemap === expected.sitemap, 'Live sitemap differs from the release build');
  assert(articleBody(article) === expected.body, `Stale article at ${path}`);
  if (image) {
    const response = await get(image);
    assert(response.headers.get('content-type')?.startsWith('image/'), `Not an image: ${image}`);
    assert(expected.bytes.equals(new Uint8Array(await response.arrayBuffer())), `Stale image: ${image}`);
  }
}

if (import.meta.main) {
  const expected = release();
  const attempts = process.argv.includes('--wait') ? 21 : 1;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await checkLive(expected);
      console.log(`Live release verified: ${origin}${expected.path}`);
      break;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.warn(`Attempt ${attempt}/${attempts}: ${error.message}. Retrying in 30 seconds.`);
      await sleep(30_000);
    }
  }
}
