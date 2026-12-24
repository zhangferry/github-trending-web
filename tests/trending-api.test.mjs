import assert from 'node:assert/strict';
import { test } from 'node:test';

const article = period => `<article>
  <h2><a href="/owner/repo">owner / repo</a></h2><p>A &amp; B</p>
  <span itemprop="programmingLanguage">C++</span>
  <a href="/owner/repo/stargazers">12,345</a><a href="/owner/repo/forks">678</a>
  <img alt="@dev" src="https://avatars.githubusercontent.com/u/1?s=40">
  <span>1,234 stars ${period}</span>
</article>`;

// The Pages service captures fetch and caches by period and language at module scope.
async function loadRoute(t, fetcher) {
  t.mock.method(globalThis, 'fetch', fetcher);
  const { onRequest } = await import(`../cloudflare/functions/api/trending.js?${encodeURIComponent(t.name)}`);
  return (query = '', method = 'GET') => onRequest({
    request: new Request('https://example.com/api/trending' + query, { method }),
  });
}

test('the digest receives a flat weekly array with period growth and legacy author fields', async t => {
  const urls = [];
  const request = await loadRoute(t, async url => {
    urls.push(String(url));
    return new Response(article('this week'));
  });
  const response = await request('?since=weekly');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.deepEqual(urls, ['https://github.com/trending?since=weekly']);
  assert.deepEqual(await response.json(), [{
    repo: '/owner/repo', desc: 'A & B', lang: 'C++', stars: 12345, forks: 678, change: 1234,
    build_by: [{ by: '/dev', avatar: 'https://avatars.githubusercontent.com/u/1?s=40' }],
  }]);
});

test('default daily, monthly and filtered weekly lists keep separate cache keys', async t => {
  const urls = [];
  const request = await loadRoute(t, async url => {
    urls.push(String(url));
    return new Response(article({ daily: 'today', monthly: 'this month', weekly: 'this week' }[url.searchParams.get('since')]));
  });
  for (const query of ['', '?since=daily&lang=all', '?since=monthly', '?since=weekly&lang=C%2B%2B']) {
    assert.equal((await request(query)).status, 200);
  }
  assert.deepEqual(urls, [
    'https://github.com/trending?since=daily',
    'https://github.com/trending?since=monthly',
    'https://github.com/trending/c%2B%2B?since=weekly',
  ]);
});

test('upstream failure never serves the historical daily seed as a live list', async t => {
  const request = await loadRoute(t, async () => new Response('unavailable', { status: 503 }));
  for (const query of ['?since=weekly', '?since=daily']) {
    const response = await request(query);
    assert.equal(response.status, 503);
    assert.ok((await response.json()).error);
  }
});

test('unsupported windows and methods do not fall through to the daily list', async t => {
  const request = await loadRoute(t, async () => new Response(article('today')));
  assert.equal((await request('?since=yearly')).status, 400);
  assert.equal((await request('', 'POST')).status, 405);
  assert.equal(fetch.mock.callCount(), 0);
});
