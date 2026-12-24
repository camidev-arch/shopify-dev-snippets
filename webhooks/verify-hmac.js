// Check that a webhook really comes from Shopify.
// Guide: https://cartstack.tech/shopify-webhooks-setup-verify-debug/
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * @param rawBody    The untouched request body (Buffer or string), before JSON parsing.
 * @param hmacHeader Value of the X-Shopify-Hmac-Sha256 header.
 * @param secret     Your app's client secret.
 */
export function isValidWebhook(rawBody, hmacHeader, secret) {
  if (!secret) throw new TypeError('Missing client secret');
  if (typeof hmacHeader !== 'string' || !hmacHeader) return false;

  const expected = Buffer.from(createHmac('sha256', secret).update(rawBody).digest('base64'));
  const received = Buffer.from(hmacHeader);

  // timingSafeEqual throws when lengths differ, so a bad header would become a 500.
  return expected.length === received.length && timingSafeEqual(expected, received);
}
