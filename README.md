# Shopify Dev Snippets

[![Tests](https://github.com/camidev-arch/shopify-dev-snippets/actions/workflows/test.yml/badge.svg)](https://github.com/camidev-arch/shopify-dev-snippets/actions/workflows/test.yml)

Small Shopify code examples you can copy into a real project. Each one handles the errors that short tutorials usually skip, and links to a guide that explains it.

No dependencies, except Express in one example. Copy the file you need and change it.

## What is inside

| Snippet | What it solves | Guide |
| --- | --- | --- |
| [`admin-api/idempotent-retry.js`](admin-api/idempotent-retry.js) | Retry an inventory change without running it twice | [Idempotency keys](https://cartstack.tech/shopify-idempotency-keys-admin-api/) |
| [`admin-api/paginate-products.js`](admin-api/paginate-products.js) | Read every product and respect the query cost limit | [GraphQL pagination](https://cartstack.tech/shopify-graphql-pagination/) |
| [`webhooks/verify-hmac.js`](webhooks/verify-hmac.js) | Confirm that a webhook comes from Shopify | [Webhooks](https://cartstack.tech/shopify-webhooks-setup-verify-debug/) |
| [`webhooks/express-example.js`](webhooks/express-example.js) | Verify, skip duplicates and queue the work | [Webhooks](https://cartstack.tech/shopify-webhooks-setup-verify-debug/) |
| [`liquid/metafields.liquid`](liquid/metafields.liquid) | Show text, rich text, images and lists | [Metafields in Liquid](https://cartstack.tech/metafields-in-liquid/) |
| [`liquid/section-refresh.js`](liquid/section-refresh.js) | Update part of a page without a reload | [Section Rendering API](https://cartstack.tech/shopify-section-rendering-api/) |
| [`functions/volume-discount`](functions/volume-discount) | 10% off lines with three or more units | [Volume discount](https://cartstack.tech/shopify-functions-volume-discount/) |
| [`functions/cart-validation`](functions/cart-validation) | Block checkout below a minimum per vendor | [Cart validation](https://cartstack.tech/shopify-cart-validation-function/) |
| [`mcp/`](mcp) | Connect Shopify Dev MCP to Cursor or VS Code | [AI Toolkit vs Dev MCP](https://cartstack.tech/shopify-ai-toolkit-vs-dev-mcp/) |

## Run the tests

You need Node 20 or newer.

```bash
npm test
```

## What has been tested

- **Automated tests with simulated responses:** both Admin API files, the webhook signature check, the logic of both Functions, and the request part of `section-refresh.js`.
- **Checked by hand with local requests:** `express-example.js`, with a valid signature, a duplicate and a bad signature.
- **Not tested yet:** `metafields.liquid` and the DOM swap in `section-refresh.js`. The Functions have not been built with the Shopify CLI or run in a store.

Nothing here has run against a live store. Try it on a development store first.

The Admin API code targets version `2026-10`. Shopify releases a new version every quarter, so check the [release notes](https://shopify.dev/changelog) before you upgrade.

## Using the Functions

Each folder has the input query and the logic. Create an extension with `shopify app generate extension`, then replace the generated files. Test with `shopify app function run` before you deploy.

## Using the MCP config

- **Cursor:** Settings, Tools and MCP, New MCP server. On Windows, use `cursor-windows.json` if the normal one cannot connect.
- **VS Code:** run "MCP: Open User Configuration" and paste `vscode.json`.

The server sends usage data to Shopify by default. The guide explains how to turn that off.

## Found a mistake?

Open an issue with the API version and the error message. Corrections are welcome.

## Author

Juan Camilo Niño, full stack developer. [Portfolio](https://jndevelopment.xyz) · [CartStack.tech](https://cartstack.tech)

Not affiliated with Shopify Inc.

## License

[MIT](LICENSE)
