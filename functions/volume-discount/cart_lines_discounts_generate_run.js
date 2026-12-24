// Shopify Function: 10% off any cart line with three or more units.
// Target: cart.lines.discounts.generate.run
// Guide: https://cartstack.tech/shopify-functions-volume-discount/

// The CLI also generates these as enums in ../generated/api.
// Plain strings keep the function testable without a build.
const PRODUCT_CLASS = 'PRODUCT';
const FIRST = 'FIRST';

const MIN_QUANTITY = 3;
const PERCENT_OFF = 10;

export function cartLinesDiscountsGenerateRun(input) {
  if (!input.discount.discountClasses.includes(PRODUCT_CLASS)) return { operations: [] };

  const targets = input.cart.lines
    .filter((line) => line.quantity >= MIN_QUANTITY)
    .map((line) => ({ cartLine: { id: line.id } }));

  if (targets.length === 0) return { operations: [] };

  return {
    operations: [
      {
        productDiscountsAdd: {
          candidates: [
            {
              message: `${PERCENT_OFF}% off ${MIN_QUANTITY} or more`,
              targets,
              value: { percentage: { value: PERCENT_OFF } },
            },
          ],
          selectionStrategy: FIRST,
        },
      },
    ],
  };
}
