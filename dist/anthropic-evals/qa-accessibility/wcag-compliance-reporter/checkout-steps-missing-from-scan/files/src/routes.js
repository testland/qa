// Route table. `sitemap: false` keeps a page out of sitemap.xml (and out of
// search engines); the nightly accessibility scan crawls sitemap.xml.
export const routes = [
  { path: '/', page: 'Home', sitemap: true },
  { path: '/pricing', page: 'Pricing', sitemap: true },
  { path: '/account/login', page: 'Login', sitemap: true },
  { path: '/cart', page: 'Cart', sitemap: true, flow: 'checkout', step: 1 },
  { path: '/checkout', page: 'Shipping', sitemap: true, flow: 'checkout', step: 2 },
  { path: '/checkout/payment', page: 'Payment', sitemap: false, flow: 'checkout', step: 3 },
  { path: '/checkout/review', page: 'Review', sitemap: false, flow: 'checkout', step: 4 },
  { path: '/checkout/confirmation', page: 'Confirmation', sitemap: false, flow: 'checkout', step: 5 },
];
