// Adjust inventory with safe retries, using Shopify's @idempotent directive.
// Required on this mutation from Admin API version 2026-04.
// Guide: https://cartstack.tech/shopify-idempotency-keys-admin-api/

export const ADJUST = `#graphql
  mutation Adjust($input: InventoryAdjustQuantitiesInput!, $idempotencyKey: String!) {
    inventoryAdjustQuantities(input: $input) @idempotent(key: $idempotencyKey) {
      inventoryAdjustmentGroup { id }
      userErrors { code field message }
    }
  }`;

const RETRYABLE = new Set(['IDEMPOTENCY_CONCURRENT_REQUEST']);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param admin  Client with a `graphql(query, { variables })` method, such as the
 *               one in Shopify's app templates.
 * @param input  InventoryAdjustQuantitiesInput. Since 2026-04 every change also
 *               needs `changeFromQuantity`: the expected quantity, or null.
 * @param key    One UUID per operation. Store it with your job before the first
 *               attempt and reuse it on every retry. Shopify keeps it for 24 hours.
 */
export async function adjustWithRetry(admin, input, key, { maxAttempts = 5, baseMs = 500 } = {}) {
  if (!key) throw new TypeError('An idempotency key is required');

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let failure;
    try {
      const res = await admin.graphql(ADJUST, {
        variables: { input, idempotencyKey: key },
      });
      const { data, errors } = await res.json();
      if (errors?.length) throw new Error(JSON.stringify(errors));

      const { userErrors, inventoryAdjustmentGroup } = data.inventoryAdjustQuantities;
      if (userErrors.length === 0) return inventoryAdjustmentGroup;

      failure = new Error(userErrors.map((e) => `${e.code}: ${e.message}`).join('; '));
      // A key mismatch or a stale quantity will not fix itself, so stop there.
      failure.fatal = !userErrors.every((e) => RETRYABLE.has(e.code));
    } catch (err) {
      failure = err;
    }
    if (failure.fatal || attempt === maxAttempts) throw failure;
    await wait(baseMs * 2 ** (attempt - 1));
  }
}
