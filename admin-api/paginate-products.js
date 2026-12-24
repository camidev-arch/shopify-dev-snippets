// Read every product with cursor pagination, pausing when the query budget is low.
// For a full catalog export, use a bulk operation instead.
// Guide: https://cartstack.tech/shopify-graphql-pagination/

const API_VERSION = '2026-10';

const QUERY = `#graphql
  query Products($cursor: String) {
    products(first: 100, after: $cursor) {
      nodes { id title }
      pageInfo { hasNextPage endCursor }
    }
  }`;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Yields products one by one, so you never hold the full catalog in memory. */
export async function* paginateProducts({ shop, token, minPoints = 200, fetchFn = fetch, sleep = wait }) {
  let cursor = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const res = await fetchFn(`https://${shop}/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': token,
      },
      body: JSON.stringify({ query: QUERY, variables: { cursor } }),
    });
    if (!res.ok) throw new Error(`Admin API returned HTTP ${res.status}`);

    const { data, errors, extensions } = await res.json();
    const throttle = extensions?.cost?.throttleStatus;

    if (errors?.length) {
      const throttled = errors.some((e) => e.extensions?.code === 'THROTTLED');
      if (!throttled) throw new Error(JSON.stringify(errors));
      await sleep(1000 * Math.ceil(minPoints / (throttle?.restoreRate ?? 50)));
      continue; // Same cursor, same page.
    }

    yield* data.products.nodes;
    ({ hasNextPage, endCursor: cursor } = data.products.pageInfo);

    if (hasNextPage && throttle && throttle.currentlyAvailable < minPoints) {
      const missing = minPoints - throttle.currentlyAvailable;
      await sleep((missing / throttle.restoreRate) * 1000);
    }
  }
}
