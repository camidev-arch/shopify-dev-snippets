// Shopify Function: block checkout when a vendor has fewer than two units.
// Target: cart.validations.generate.run
// Guide: https://cartstack.tech/shopify-cart-validation-function/

const MIN_PER_VENDOR = 2;
const CHECKOUT_STEPS = new Set(['CHECKOUT_INTERACTION', 'CHECKOUT_COMPLETION']);

export function cartValidationsGenerateRun(input) {
  // Let buyers build their cart first. Only validate at checkout.
  if (!CHECKOUT_STEPS.has(input.buyerJourney?.step)) return { operations: [] };

  const totals = new Map();
  for (const line of input.cart.lines) {
    const vendor = line.merchandise.product?.vendor;
    if (vendor) totals.set(vendor, (totals.get(vendor) ?? 0) + line.quantity);
  }

  const errors = [...totals]
    .filter(([, quantity]) => quantity < MIN_PER_VENDOR)
    .map(([vendor]) => ({
      message: `Add at least ${MIN_PER_VENDOR} items from ${vendor} to check out.`,
      target: '$.cart',
    }));

  return { operations: errors.length ? [{ validationAdd: { errors } }] : [] };
}
