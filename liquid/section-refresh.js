// Refresh theme sections without a page reload, with the Section Rendering API.
// Guide: https://cartstack.tech/shopify-section-rendering-api/

/**
 * @param ids Section IDs. Shopify renders up to five per request.
 * @param url Page that gives the sections their context. Defaults to the current one.
 * @returns   An object of section ID to HTML.
 */
export async function fetchSections(ids, { url = window.location.href, signal, fetchFn = fetch } = {}) {
  if (ids.length === 0 || ids.length > 5) throw new RangeError('Request between 1 and 5 sections');

  const target = new URL(url);
  target.hash = '';
  target.searchParams.set('sections', ids.join(','));

  const res = await fetchFn(target.toString(), { signal });
  if (!res.ok) throw new Error(`Section request returned HTTP ${res.status}`);

  const sections = await res.json();
  // A section that fails to render comes back as null, even with HTTP 200.
  const failed = ids.filter((id) => sections[id] == null);
  if (failed.length) throw new Error(`Sections did not render: ${failed.join(', ')}`);
  return sections;
}

/** Replace one element with its fresh version. Returns false if either is missing. */
export function swap(html, selector) {
  const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector(selector);
  const current = document.querySelector(selector);
  if (!fresh || !current) return false;
  current.replaceWith(fresh); // <script> tags inside the new HTML will not run.
  return true;
}

// Example:
// const { 'cart-drawer': html } = await fetchSections(['cart-drawer']);
// swap(html, '#CartDrawer');
