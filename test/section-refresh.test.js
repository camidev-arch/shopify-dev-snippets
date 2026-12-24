import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchSections } from '../liquid/section-refresh.js';

const url = 'https://shop.test/en/collections/all?sort_by=price#top';

test('keeps the page path and filters', async () => {
  let requested;
  const fetchFn = async (u) => { requested = new URL(u); return { ok: true, json: async () => ({ a: '<p></p>' }) }; };
  assert.deepEqual(await fetchSections(['a'], { url, fetchFn }), { a: '<p></p>' });
  assert.equal(requested.pathname, '/en/collections/all');
  assert.equal(requested.searchParams.get('sort_by'), 'price');
  assert.equal(requested.searchParams.get('sections'), 'a');
});
test('reports sections that come back as null', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ a: null }) });
  await assert.rejects(fetchSections(['a'], { url, fetchFn }), /did not render: a/);
});
test('allows five sections at most', async () => {
  await assert.rejects(fetchSections(['1', '2', '3', '4', '5', '6'], { url }), RangeError);
});
