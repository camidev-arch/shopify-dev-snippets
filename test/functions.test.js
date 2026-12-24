import test from 'node:test';
import assert from 'node:assert/strict';
import { cartLinesDiscountsGenerateRun as discount } from '../functions/volume-discount/cart_lines_discounts_generate_run.js';
import { cartValidationsGenerateRun as validate } from '../functions/cart-validation/cart_validations_generate_run.js';

const cart = (quantities, classes = ['PRODUCT']) => ({
  discount: { discountClasses: classes },
  cart: { lines: quantities.map((quantity, i) => ({ id: `line-${i}`, quantity })) },
});

test('discounts only lines with three or more units', () => {
  const [op] = discount(cart([2, 3, 5])).operations;
  assert.deepEqual(op.productDiscountsAdd.candidates[0].targets, [
    { cartLine: { id: 'line-1' } },
    { cartLine: { id: 'line-2' } },
  ]);
});
test('no discount below the minimum', () => assert.deepEqual(discount(cart([1, 2])), { operations: [] }));
test('no discount without the product class', () => assert.deepEqual(discount(cart([5], ['ORDER'])), { operations: [] }));

const order = (lines, step = 'CHECKOUT_INTERACTION') => ({
  buyerJourney: { step },
  cart: { lines: lines.map(([vendor, quantity]) => ({ quantity, merchandise: vendor ? { product: { vendor } } : {} })) },
});

test('blocks every vendor under the minimum', () => {
  const [op] = validate(order([['A', 1], ['B', 2], ['C', 1]])).operations;
  assert.deepEqual(op.validationAdd.errors.map((e) => e.message.match(/from (\w)/)[1]), ['A', 'C']);
});
test('adds up lines from the same vendor', () => assert.deepEqual(validate(order([['A', 1], ['A', 1]])), { operations: [] }));
test('does not validate while building the cart', () => assert.deepEqual(validate(order([['A', 1]], 'CART_INTERACTION')), { operations: [] }));
test('ignores lines without a product', () => assert.deepEqual(validate(order([[null, 1]])), { operations: [] }));
