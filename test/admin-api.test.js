import test from 'node:test';
import assert from 'node:assert/strict';
import { adjustWithRetry } from '../admin-api/idempotent-retry.js';
import { paginateProducts } from '../admin-api/paginate-products.js';

const reply = (userErrors, group = null) => ({
  json: async () => ({
    data: { inventoryAdjustQuantities: { userErrors, inventoryAdjustmentGroup: group } },
  }),
});
const failWith = (code) => reply([{ code, message: 'test' }]);

function fakeAdmin(steps) {
  const keys = [];
  return {
    keys,
    graphql: async (_query, { variables }) => {
      keys.push(variables.idempotencyKey);
      const step = steps[Math.min(keys.length, steps.length) - 1];
      if (step instanceof Error) throw step;
      return step;
    },
  };
}
const fast = { baseMs: 1 };

test('reuses the same key after a network error and a concurrent request', async () => {
  const admin = fakeAdmin([new Error('network'), failWith('IDEMPOTENCY_CONCURRENT_REQUEST'), reply([], { id: 'ok' })]);
  assert.deepEqual(await adjustWithRetry(admin, {}, 'key-1', fast), { id: 'ok' });
  assert.deepEqual(admin.keys, ['key-1', 'key-1', 'key-1']);
});

for (const code of ['IDEMPOTENCY_KEY_PARAMETER_MISMATCH', 'CHANGE_FROM_QUANTITY_STALE']) {
  test(`stops at once on ${code}`, async () => {
    const admin = fakeAdmin([failWith(code)]);
    await assert.rejects(adjustWithRetry(admin, {}, 'key-1', fast), new RegExp(code));
    assert.equal(admin.keys.length, 1);
  });
}

test('gives up after maxAttempts', async () => {
  const admin = fakeAdmin([failWith('IDEMPOTENCY_CONCURRENT_REQUEST')]);
  await assert.rejects(adjustWithRetry(admin, {}, 'key-1', { ...fast, maxAttempts: 3 }));
  assert.equal(admin.keys.length, 3);
});

test('requires a key', async () => {
  await assert.rejects(adjustWithRetry(fakeAdmin([]), {}, undefined), TypeError);
});

const page = (ids, endCursor, currentlyAvailable = 1000) => ({
  data: { products: { nodes: ids.map((id) => ({ id })), pageInfo: { hasNextPage: !!endCursor, endCursor } } },
  extensions: { cost: { throttleStatus: { currentlyAvailable, restoreRate: 100 } } },
});

async function run(pages) {
  const cursors = [];
  const sleeps = [];
  const fetchFn = async (_url, { body }) => {
    cursors.push(JSON.parse(body).variables.cursor);
    return { ok: true, json: async () => pages[cursors.length - 1] };
  };
  const ids = [];
  for await (const p of paginateProducts({ shop: 's', token: 't', fetchFn, sleep: async (ms) => sleeps.push(ms) })) ids.push(p.id);
  return { ids, cursors, sleeps };
}

test('walks every page in order', async () => {
  const r = await run([page([1, 2], 'a'), page([3], null)]);
  assert.deepEqual(r, { ids: [1, 2, 3], cursors: [null, 'a'], sleeps: [] });
});

test('waits when the query budget is low', async () => {
  const r = await run([page([1], 'a', 50), page([2], null)]);
  assert.deepEqual(r.sleeps, [1500]);
});

test('retries the same page when throttled', async () => {
  const throttled = { errors: [{ extensions: { code: 'THROTTLED' } }] };
  const r = await run([page([1], 'a'), throttled, page([2], null)]);
  assert.deepEqual(r.ids, [1, 2]);
  assert.deepEqual(r.cursors, [null, 'a', 'a']);
});

test('throws on other GraphQL errors', async () => {
  await assert.rejects(run([{ errors: [{ message: 'bad query' }] }]), /bad query/);
});
