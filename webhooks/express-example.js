// Webhook endpoint: verify, skip duplicates, queue, then answer.
// Needs Express: npm install express
// Run: SHOPIFY_CLIENT_SECRET=... node webhooks/express-example.js
import express from 'express';
import { isValidWebhook } from './verify-hmac.js';

const app = express();
const seen = new Set(); // Demo only. Use Redis or a database table with an expiry.
const queue = { add: async (name, payload) => console.log(name, payload.id) }; // Replace with yours.

// express.raw keeps the body as a Buffer. express.json would break the signature check.
app.post('/webhooks/orders-create', express.raw({ type: '*/*' }), async (req, res) => {
  if (!isValidWebhook(req.body, req.get('X-Shopify-Hmac-Sha256'), process.env.SHOPIFY_CLIENT_SECRET)) {
    return res.status(401).send('Invalid signature');
  }

  const id = req.get('X-Shopify-Webhook-Id');
  if (seen.has(id)) return res.status(200).send('Duplicate, skipped');

  try {
    // Queue first, then answer. If this fails, the 500 makes Shopify retry.
    await queue.add('process-order', JSON.parse(req.body.toString('utf8')));
    seen.add(id);
    res.status(200).send('ok');
  } catch (err) {
    console.error(err);
    res.status(500).send('Could not queue the event');
  }
});

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
