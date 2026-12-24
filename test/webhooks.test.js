import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { isValidWebhook } from '../webhooks/verify-hmac.js';

const secret = 'test-secret';
const body = Buffer.from('{"id":1,"name":"Camión"}');
const good = createHmac('sha256', secret).update(body).digest('base64');

test('accepts a valid signature', () => assert.equal(isValidWebhook(body, good, secret), true));
test('rejects a changed body', () => assert.equal(isValidWebhook(Buffer.from('{}'), good, secret), false));
test('rejects another secret', () => assert.equal(isValidWebhook(body, good, 'other'), false));
test('rejects a header of a different length without throwing', () => assert.equal(isValidWebhook(body, 'short', secret), false));
test('rejects a missing header', () => assert.equal(isValidWebhook(body, undefined, secret), false));
test('fails loudly without a secret', () => assert.throws(() => isValidWebhook(body, good, ''), TypeError));
