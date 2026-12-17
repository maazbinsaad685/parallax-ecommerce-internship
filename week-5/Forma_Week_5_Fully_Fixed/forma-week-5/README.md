# Forma

## Overview

Forma is a Weeks 1â€“2 internship storefront built with React and Vite. It pairs a
quiet green-and-neutral design with a working product catalog. All prices,
ratings, inventory, and variants are demonstration data. Week 2 supports mock orders and demo payments only; no real payments
are accepted.

## Week 1 Progress

- React + Vite with JavaScript and the `@/` source alias.
- Tailwind CSS v4 configured with its Vite plugin; reusable design tokens and
  component styles live in `src/styles.css`.
- Responsive catalog with 60 products across seven categories.
- MSW endpoints, skeleton loading, error handling, and retry.
- Case-insensitive title search, category filtering, and combined filters.
- Grid/list layouts, sorting, and clear-filter empty states.
- Persistent light/dark mode, semantic controls, skip link, focus styles,
  product image text alternatives, and reduced-motion support.
- Product details fetched through the API. Cart and checkout preview routes.
- Storybook with documented Button, Input, and ProductCard states.
- Four low-fidelity SVG wireframes.
- Prettier formatting at an 80-character target and VS Code word wrap enabled.

## Tech Stack

React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router 7, MSW 3,
Storybook 10, Lucide React, Vitest, and Prettier. Exact resolved versions are
recorded in `package-lock.json`.

## Installation

Use Node.js 22.12 or newer (Node 24 was used for validation).

For the downloaded ZIP, extract it and open the `forma-week-1` folder in VS Code.
Open its integrated terminal and run:

```bash
npm install
npm run dev
```

Open the localhost URL printed by Vite. On Windows PowerShell, use `npm.cmd`
in place of `npm` if script execution policy blocks `npm.ps1`.

If you later put the project in your existing Git repository, clone your actual
repository URL. Replace `YOUR_REPOSITORY_URL` below; it is a placeholder because
no repository URL was provided for this project.

```bash
git clone YOUR_REPOSITORY_URL forma
cd forma
npm install
npm run dev
```

Do not open `index.html` directly. Vite compiles JSX and Tailwind, and MSW needs
localhost or HTTPS. No environment variables or separate API server are needed.

## Storybook

Run in a second terminal:

```bash
npm run storybook
```

Open `http://localhost:6006`. Stories include primary/secondary/disabled buttons,
labelled/default/placeholder/disabled inputs, and normal/low-stock/out-of-stock
product cards. The toolbar switches light and dark themes.

```bash
npm run build-storybook
```

The static component documentation is generated in `storybook-static/`.

## Mock API

The app starts MSW before rendering and calls `fetch` through `useProducts`.
Catalog components never import the dataset directly.

| Request                     | Result                              |
| --------------------------- | ----------------------------------- |
| `GET /api/products`         | 60 products after a simulated delay |
| `GET /api/products/:id`     | Product details or a 404 response   |
| `GET /api/products?error=1` | Deliberate 503 response for testing |

Open `/?apiError=1` to inspect the catalog error state. Retry keeps failing while
that flag is present; remove it to restore the successful response. There are no
random failures. Search and categories are stored in URL query parameters.

MSW uses a service worker only to intercept mock API requests. No offline cache,
PWA installation, or future-week service worker features are implemented.
The mock API intentionally runs in both development and production previews.
Replace it with a real API before using the storefront commercially.

## Project Structure

| Folder               | Purpose                                                 |
| -------------------- | ------------------------------------------------------- |
| `src/components/`    | Header, filters, search, view toggle, and product cards |
| `src/components/ui/` | Reusable Button, Input, and Skeleton primitives         |
| `src/pages/`         | Catalog, ProductDetails, Cart, and Checkout             |
| `src/layouts/`       | Shared navigation, page shell, and footer               |
| `src/hooks/`         | Fetch lifecycle and persistent theme                    |
| `src/data/`          | Local product JSON                                      |
| `src/mocks/`         | MSW worker setup and HTTP handlers                      |
| `src/utils/`         | Filtering, currency formatting, and automated tests     |
| `public/images/`     | Locally bundled product images                          |
| `.storybook/`        | Component documentation configuration                   |
| `.vscode/`           | Word wrap and editor formatting settings                |
| `docs/wireframes/`   | Four browser-viewable SVG wireframes                    |

## Wireframes

Open the SVG files directly in a browser:

- `docs/wireframes/catalog-wireframe.svg`
- `docs/wireframes/product-details-wireframe.svg`
- `docs/wireframes/cart-wireframe.svg`
- `docs/wireframes/checkout-wireframe.svg`

## Validation

```bash
npm test
npm run build
npm run format:check
```

See `docs/verification.md` for the checks performed and environment limitations.
The production build is written to `dist/`. Run `npm run preview` to inspect it.
When deploying elsewhere, configure your static host to serve `index.html` for
unknown routes so direct links to `/products/14` work.

## Data and Images

Product names, descriptions, sample prices, and images were adapted from
[DummyJSON](https://dummyjson.com/). The selected dataset is stored locally and
the 60 thumbnails are bundled; there is no runtime dependency on that service.
Variants and stock edge cases were adjusted for this exercise. Product claims
and stock are fictional demonstrations, not verified commercial information.
Brand names belong to their respective owners.

## Continuing in Week 2

Keep working in the same project and Git repository. If you want weekly backup
folders, keep those outside the repository. No Git repository was initialized,
no history was changed, and nothing was pushed to GitHub during creation.

## Future Work

Later weeks will add optimistic updates with rollback, WebSocket inventory,
a lazy-loaded 3D viewer, offline/PWA behavior,
and deeper accessibility/performance work. This version does not claim WCAG
certification or a Lighthouse score of 100.

# Week 2 Progress

The Week 1 catalog, filtering, sorting, grid/list views, themes, local imagery,
Storybook stories, and wireframes are retained. The Week 1 progress list above
records the original milestone; the cart and checkout previews are now functional.

## Implemented features

- Product Details fetches the selected ID from MSW through TanStack React Query.
  Existing product images, title, price, brand, category, rating, description,
  and stock remain visible. Variant selectors use each product's actual mock
  options (including clothing sizes and colors), with quantity controls, add to
  cart, unavailable-product errors, retry, skeletons, and out-of-stock handling.
- The shopping bag merges identical product/variant combinations and separates
  different variants. Quantities must be positive integers and cannot exceed
  aggregate product stock across variants. Remove items, view unit prices and
  line totals, continue shopping, or proceed to checkout. The header badge counts
  units. Cart data persists in `localStorage` under `forma-cart-v1`; malformed
  entries are discarded, and unavailable browser storage displays a warning.
- Server data is owned by React Query; client cart state is separate React context.
  Queries are cached for 60 seconds, do not automatically refetch on window focus,
  and use explicit retry after errors. Successful orders invalidate product
  queries because the mock inventory has changed. Orders are also added to the
  query cache. Monetary totals are calculated in cents.
- A real XState v5 machine controls `cart â†’ shipping â†’ payment â†’ submitting â†’
confirmation`. Guards reject empty bags, invalid shipping and unknown payment
  choices. Submission is an invoked promise actor; repeated submit/back events
  are ignored while it is pending. Failed orders return to payment with the
  original bag and shipping information, and can be retried. Back navigation
  preserves shipping within the mounted checkout.
- Shipping includes accessible labels, autocomplete, required-field checks,
  email and 7â€“15-digit phone validation, inline errors and focus on the first
  invalid field. Use fictional customer details for this exercise.
- Demo payment offers explicit success/failure scenarios. It collects no card
  data, uses no gateway, and makes no real charges. `POST /api/orders` validates
  products, variants, aggregate stock and shipping, uses authoritative mock
  prices, and deduplicates successful requests by request ID.
- Confirmation shows the generated order ID, shipping destination, purchased
  variants, quantities and total. The cart clears only after a successful order.
  Shipping is free in this demo; no separate taxes or fees are added.
- New UI uses the existing theme variables, buttons, inputs, spacing and responsive
  breakpoints. No WebSockets, 3D viewer or PWA functionality was added.

## New dependencies

Runtime: `@tanstack/react-query` 5.105.3, `xstate` 5.33.3,
`@xstate/react` 6.1.0. Development: `eslint`, `@eslint/js`,
`eslint-plugin-react-hooks`, and `@playwright/test`.
The lockfile records exact versions. Use Node 22.13+ or Node 24 LTS for the
new ESLint tooling.

## Updated structure and file changes

| Location                                                                                  | Changes                                                  |
| ----------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `src/api/client.js`                                                                       | Query client, JSON request and order submission helpers  |
| `src/state/CartContext.jsx`                                                               | Cart provider and localStorage persistence               |
| `src/state/checkoutMachine.js`                                                            | Checkout guards, transitions and async order actor       |
| `src/utils/cart.js`, `src/utils/shipping.js`                                              | Pure cart rules, currency totals and shipping validation |
| `src/components/ProductPurchase.jsx`, `QuantitySelector.jsx`                              | Variant selection and purchase controls                  |
| `src/components/CartItems.jsx`, `OrderSummary.jsx`                                        | Shared bag/order display                                 |
| `src/components/ShippingForm.jsx`, `PaymentStep.jsx`                                      | Shipping and demo payment UI                             |
| `src/pages/ProductDetails.jsx`, `Cart.jsx`, `Checkout.jsx`                                | Upgraded existing routes                                 |
| `src/main.jsx`, `src/components/Header.jsx`                                               | Providers and live bag badge                             |
| `src/hooks/useProducts.js`, `src/mocks/handlers.js`                                       | React Query integration and mock ordering API            |
| `src/styles.css`                                                                          | Theme-aware Week 2 styles and mobile layouts             |
| `src/utils/cart.test.js`, `src/state/checkoutMachine.test.js`, `src/mocks/orders.test.js` | Unit, state machine and API tests                        |
| `e2e/store.spec.js`, `playwright.config.js`                                               | Desktop/mobile browser journeys                          |
| `eslint.config.js`, `vite.config.js`, `package.json`, `package-lock.json`, `.gitignore`   | Tooling, dependency and test configuration               |
| `README.md`, `docs/week-2-verification.md`                                                | Week 2 documentation and actual validation results       |

## Run in your existing repository

This is an update of the uploaded `forma-week-1` folder, not a new scaffold.
The ZIP contains no `.git` directory. Copy its contents into your existing
project folder, replacing matching files while keeping your existing `.git`
directory. No repository was initialized and nothing was pushed to GitHub.

```bash
npm install
npm run dev
```

Keep that terminal running and open the localhost link it prints. On Windows
PowerShell, if `npm.ps1` is blocked, use:

```powershell
npm.cmd install
npm.cmd run dev
```

Storybook runs separately:

```bash
npm run storybook
```

## Testing instructions

```bash
npm test
npm run lint
npm run build
npm run build-storybook
npm run format:check
npx playwright install chromium
npm run test:e2e
```

Vitest covers the original catalog, cart merging, variant separation, stock,
quantity validation, persisted data, shipping errors, guarded machine transitions,
payment retry, duplicate submissions and mock order validation. Playwright covers
browser journeys at desktop and mobile sizes. See `docs/week-2-verification.md`
for the checks actually executed and any environment workarounds.

To inspect error states, visit `/?apiError=1` or `/products/11?apiError=1`.
Remove the query parameter to restore success. Select the failed demo payment
option to test retry; select successful payment to finish the order.

## Demo limitations

Mock orders and inventory changes live in memory and reset on a full reload.
Cart data persists, but checkout progress and confirmation are not saved across
reloads. Refreshing checkout starts at bag review; refreshing after a successful
order shows an empty bag. Product photos and variant choices are limited to the
existing Week 1 dataset; selecting a variant does not invent new photographs.
The API validates stock and prices again at submission. This is a mock storefront,
not a production payment, inventory or order-management system.

## Week 2 corrections

The cart now uses `src/state/cartMachine.js` as its single source of truth.
ADD_ITEM, REMOVE_ITEM, INCREASE_QUANTITY, DECREASE_QUANTITY, SET_QUANTITY
and CLEAR_CART events reuse stock and variant validation. CartContext preserves
localStorage persistence and the existing checkout interface. Checkout remains
controlled by its original XState machine.

ProductGallery supports thumbnail selection, arrow keys, Home/End, visible focus,
selected buttons and broken-image fallbacks. The Annibale Colombo Bed includes
a second locally bundled product photograph from DummyJSON. Other products
honestly show one image when no additional photograph is provided.

Toasts provides automatic dismissal, success/error colors, a polite live region
and a dismiss button. Cart actions and HTTP API errors report feedback; successful
mock orders report success. Inline validation remains. No dependencies were added.

New files: src/state/cartMachine.js, src/state/cartMachine.test.js,
src/components/ProductGallery.jsx, src/components/Toasts.jsx,
src/utils/notifications.js, public/images/11-view-2.webp.
Modified: src/state/CartContext.jsx, src/pages/ProductDetails.jsx, src/main.jsx,
src/api/client.js, src/styles.css, src/data/products.json, .prettierrc, README.md.

Verification: 29 unit/API/machine tests passed; production build and lint passed.
Storybook build was attempted but blocked by this host's network-interface error.
Browser verification is not claimed. Original Week 1 documentation above is retained.
Modified JavaScript and JSX use Prettier with printWidth 90.

Extract the archive, then open the inner forma-week-1 folder containing package.json:

```powershell
cd forma-week-1
npm.cmd install
npm.cmd run dev
```

Checks: npm.cmd test, npm.cmd run lint, npm.cmd run build,
npm.cmd run test:e2e, npm.cmd run build-storybook.
Run npm.cmd run storybook in a separate terminal for component previews.

# Week 3 Progress â€” Optimistic UI & Checkout

Cart actions now update XState immediately and use TanStack React Query mutations
to POST /api/cart/mutate. The MSW handler waits 900ms, validates the event against
inventory, and returns the accepted items. Existing gallery, catalog, checkout,
themes and Storybook files remain.

Requests are serialized. The queue retains the last confirmed snapshot and replays
pending events over it after each response. Failed actions are removed, restoring
totals without discarding later independent edits. Dependent edits that become
invalid after rollback are rejected. There is no second React Query cart cache.
A saving indicator is shown; checkout progression waits for the queue to settle.
Only settled cart state is persisted: refreshing during pending changes restores
the previous settled bag. The mock cart endpoint is stateless and receives the
confirmed base with each event; it is a demo protocol, not a production backend.

To demonstrate rollback, open browser Developer Tools â†’ Console and run:

```js
sessionStorage.setItem('forma-fail-next-cart', '1');
```

Then add, remove or update an item. The UI changes immediately and rolls back
after approximately 900ms, with an error toast. Repeat the action to retry.
Ordinary requests do not randomly fail. Requests queue when changes happen rapidly.

Checkout still uses Cart â†’ Shipping â†’ Payment â†’ Confirmation. It validates positive
quantities and stock before progression, trims shipping data, retains field-specific
required/email/phone errors, validates mock payment scenarios, prevents duplicate
submission and clears the bag only on order success. The order API validates live
inventory again. No real payment credentials are collected.

Verification: npm test passed 40 tests; npm run lint and npm run build passed.
New queue tests cover additions, removals, increases/decreases, manual quantities,
rollback, totals, variants, pending state and closely timed operations.
Existing checkout regression tests remain; their fixture now includes stock.
Playwright is configured for widths 320, 375, 768, 1024 and 1440. Execution was
attempted but Chromium is missing. Storybook build was attempted but blocked by
uv_interface_addresses on this host. Visual/layout verification remains manual.
No new dependencies were added.

Created: src/state/optimisticCart.js and src/state/optimisticCart.test.js.
Modified: CartContext.jsx, cartMachine.js, checkoutMachine.js,
checkoutMachine.test.js, mocks/handlers.js, pages/Checkout.jsx, styles.css,
playwright.config.js and README.md.

Open the extracted forma-week-3 folder containing package.json:

```powershell
npm.cmd install
npm.cmd run dev
```

Tests: npm.cmd test
Lint: npm.cmd run lint
Build: npm.cmd run build
Storybook: npm.cmd run storybook
Browser setup: npx.cmd playwright install chromium
Browser checks: npm.cmd run test:e2e

Manually check optimistic feedback, failed requests, shipping errors, mock payment
failure/retry, confirmation, keyboard navigation, dark mode and horizontal overflow
at each configured width. Browser verification is not claimed complete.

# Week 4 Progress â€” Real-Time WebSockets

Week 4 extends the existing project. The prior catalog, images, themes, XState
machines, React Query integration, optimistic queue and tests are retained.

## Architecture

A Node HTTP service on 127.0.0.1:3001 owns the session inventory and orders.
It reuses the MSW handlers on the server through MSW's Node interceptor.
Browser MSW passes API traffic to the Vite proxy instead of keeping independent
tab inventories. Native browser WebSockets connect to /live through that proxy;
the Node ws server broadcasts versioned INVENTORY snapshots.

The initial connection and every reconnect receive a complete snapshot.
A server-session identifier allows reconciliation after a service restart.
Clients validate messages and ignore duplicate or older versions. React Query
product caches and late product responses use the latest accepted stock snapshot.
The XState cart receives stock updates without deleting or clamping items.
Pending optimistic requests retain their serial queue and rollback logic.
Removing or reducing an overstock item remains possible.

Successful orders validate authoritative stock and deduct inventory atomically
before broadcasting. Repeated order request IDs return the same order without
deducting stock again. State is in memory: restarting the Node service resets
inventory and order history. This is a mock demo, not a production payment system.

## Connection and checkout policy

The header shows Connecting, Connected, Reconnecting or Disconnected.
Reconnect uses approximately 1, 2, 4, 8 seconds with jitter and a 30-second cap.
Successful opening resets retries; intentional unmount cancels timers/listeners.
A socket drop never clears shipping, payment state or the cart.

Checkout can proceed without a live socket when the HTTP order API is reachable.
That API always checks current stock. If it is unreachable or stock is insufficient,
checkout retains information and offers retry/back navigation. Reconnection alone
does not submit an order. Request IDs protect retries during the active session.
Cart review blocks progression when known stock is insufficient; later stock drops
show a review-bag warning, and final order validation remains server-authoritative.

## Windows setup

Open the extracted forma-week-4 folder containing package.json.
Use Node 22.13 or newer (the existing project requirement).

```powershell
npm.cmd install
npm.cmd run dev
```

One command starts Node and Vite. Open http://127.0.0.1:5173/.
Stop both with Ctrl+C. For separate terminals, use npm.cmd run server and
npx.cmd vite. Port 3001 serves API/WebSockets; port 5173 serves the frontend.

New dependencies: ws and concurrently. No Git repository or GitHub push was created.

## Demonstrate two-tab synchronization

1. Start the app and open /products/11 in two tabs.
2. Wait for Live stock: Connected in both.
3. In Tab A expand Inventory test tools (development).
4. Set Product ID to 11, Stock to 12, then click Set shared stock.
5. Both product stock labels update without refreshing.
6. Click Disconnect socket in Tab A. Observe Reconnecting then Connected.
7. Change stock in Tab B while Tab A reconnects; Tab A receives the latest snapshot.
8. Add the bed to a bag and begin shipping. Enter a name, force a disconnect,
   and check that the typed name remains.
9. While on payment in Tab A, set stock to 0 in Tab B. The bag warning appears,
   and an attempted order is rejected without clearing the bag.
10. Restore stock, retry checkout, and observe the stock deduction in the other tab.

The stock tools and disconnect button are compiled out of production frontend
builds. Set NODE_ENV=production on the deployed Node service to disable its
development stock endpoint and forced-disconnect command.

Week 3 rollback testing still works:
sessionStorage.setItem('forma-fail-next-cart', '1') in the browser console,
then perform a cart action. The delayed HTTP failure triggers rollback.

## Verification

All 40 previous unit tests remain. The suite now has 49 passing tests.
New coverage includes message validation, ordering, new server sessions, cache
reconciliation, exponential delay/jitter/cap, retry reset, cleanup, checkout
preservation on socket loss, and retained overstock items after rollback/refresh.
Real-server integration tests connect two ws clients, change shared stock, force
disconnect, verify fresh snapshots, submit orders, observe broadcasts, verify
idempotent retries and reject insufficient stock and invalid inventory inputs.

Executed successfully: npm test, npm run lint, npm run build.
npm run dev starts both processes; localhost binding avoids this host's restricted
network-interface enumeration.
Storybook build was attempted but this host raises uv_interface_addresses.
Chromium download failed. Browser tests were attempted but could not launch a
browser. Do not interpret these as passed browser/layout checks.

Playwright includes 320, 375, 768, 1024 and 1440 widths and a new two-tab scenario.
On your computer run npx.cmd playwright install chromium, then npm.cmd run test:e2e.
Manually inspect both themes, keyboard focus, stock warnings, toasts, forms and
horizontal overflow at those widths. Browser-level verification remains outstanding.

## Deployment

A static frontend alone cannot provide the WebSocket/order service.
Deploy Node alongside the frontend and reverse-proxy /api and /live to it,
including WebSocket upgrade headers. Use HTTPS/WSS in production.
VITE_WS_URL may override the browser socket URL at build time.
The HTTP API uses same-origin /api; configure your reverse proxy accordingly.
The backend binds loopback for local development; expose it through a reverse
proxy or adapt the bind address for your hosting platform.
Persist inventory/order IDs and add authentication before any real-world use.

## Files

Created server/index.js and src/realtime/{connection.js,connection.test.js,
LiveInventory.jsx,stockCache.js,server.test.js}; added e2e/realtime.spec.js.
Updated MSW handlers/browser routing, cart utilities/queue/context, checkout
validation/view, product fetching, header, cart warnings, styles, Vite/Playwright
configuration, package manifests and README. Relative imports in shared .js
modules now include extensions so Node can reuse the existing validation.
Prettier uses printWidth 90; existing files were formatted consistently.

# Week 5 Progress â€” Interactive Media & Advanced Product UX

This separate Week 5 copy preserves the Week 4 backup. No Git repository or
GitHub push was created. No Week 6 PWA features were added.

The current product media implementation and verification commands are documented
under [Week 5 all-product 3D viewer](#week-5-all-product-3d-viewer).

## Gallery correction and remaining gaps

50 of 60 products now have at least two distinct local images (49 newly improved,
plus the previously complete bed). Additional photographs came from the matching
DummyJSON product records at https://dummyjson.com/products?limit=0.
media-sources.json records the product/source URLs. Image use remains for this
mock educational storefront; no new blanket commercial image license is asserted.

I reviewed the 50 image pairs visually for relevance and distinct views.
Pillow decoded every referenced file and compared decoded pixel hashes.
There are no missing/undecodable referenced files. Tests additionally verify
local references, WebP headers and non-identical file hashes.

These ten products still have only one verified source image:

- 137 American Football
- 44 Family Tree Photo Frame
- 47 Table Lamp
- 101 Apple AirPods Max Silver
- 102 Apple Airpower Wireless Charger
- 103 Apple HomePod Mini Cosmic Grey
- 138 Baseball Ball
- 140 Basketball
- 141 Basketball Rim
- 142 Cricket Ball

Their source records did not provide a second image. No duplicate, invented view,
or unrelated image was added. The every-product two-image requirement remains
incomplete. See media-audit.json for the exact machine-readable gaps.

npm.cmd run audit:media runs the strict audit and intentionally exits nonzero
until all ten gaps are fixed. This optional image-decoding audit requires Python
and Pillow: py -m pip install Pillow. Python is not needed to run the website.
The regular JavaScript test suite includes media file/reference validation.

## Run and demonstrate

Open the extracted forma-week-5 folder containing package.json:

```powershell
npm.cmd install
npm.cmd run dev
```

This starts the existing API/WebSocket service and Vite.
Open http://127.0.0.1:5173/products/140 and click 3D View.
Try drag, pinch, keyboard rotation/zoom and Reset view.
Switch back to Images and verify the selected quantity remains.
For the expanded two-image gallery, open /products/78 and select each thumbnail.

Development fallback checks:

- /products/140?noWebGL=1 forces unsupported-WebGL fallback.
- /products/140?modelError=1 requests a missing model after selecting 3D View.
- In browser graphics tools, simulate context loss and confirm image fallback.
  Add to Cart and the rest of the product page should remain usable in each case.

Use the existing two-tab inventory tools to verify stock updates while 3D is open.
Complete mock checkout and confirm the viewer does not change cart or order data.

## Tests and performance

Executed: npm test â€” 60 tests passed, including all 49 previous tests.
New tests cover availability, media switching, unsupported WebGL, context-loss
fallback, error containment, rotation/zoom bounds, model parsing and asset audits.
Existing real WebSocket server tests still pass. npm run lint and npm run build
also passed.

The strict image audit reports 50/60 complete and fails for the ten known gaps;
that result is not counted as a passed all-product audit.

Build measurements:

- Main app: 379.46 kB minified / 119.70 kB gzip.
- Previous Week 4 main app: 377.38 kB / 119.00 kB gzip.
- Lazy 3D chunk: 1,015.09 kB / 271.19 kB gzip.
- Existing MSW browser chunk: 395.32 kB / 152.61 kB gzip.

Three.js is in the separate lazy chunk, not the initial main application chunk.
Vite warns that the lazy 3D chunk exceeds 500 kB; its download is deferred until
requested. These are build sizes, not a mobile speed benchmark or Lighthouse score.
No measured FPS, memory, CLS or Lighthouse scores are claimed.

Chromium installation failed; Playwright was attempted but could not launch.
Storybook build was attempted and failed on the host's uv_interface_addresses
restriction. Manual WebGL, touch, keyboard, mobile layout and performance checks
remain outstanding. Browser tests in e2e/media.spec.js cover fallback, on-demand
model requests, keyboard interaction, reset and purchase-control availability.

On a machine with browser support:

```powershell
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run build-storybook
```

Check 320, 375, 768, 1024 and 1440px widths, both themes, no horizontal overflow,
and no unwanted inventory changes. Use Network to confirm no model download
before clicking 3D View. Record mobile CPU/network throttling, layout shifts and
memory before/after repeated switching; these were not measurable here.

## Dependencies and changed files

Added runtime dependencies: three, @react-three/fiber, @react-three/drei.
Added testing dependencies: @testing-library/react and jsdom.

Created src/components/media (viewer, switcher, error boundary, control helpers
and tests), e2e/media.spec.js, public/models/basketball.gltf,
scripts/build-basketball.py, scripts/audit-media.py, media-sources.json,
media-audit.json and local gallery images.
Modified ProductDetails.jsx, ProductGallery.jsx, products.json, styles.css,
package.json, package-lock.json and this README.
Other Week 1â€“4 components, machines and server code were preserved.

### Week 5 Debugging and Stability Fixes

This corrected copy preserves the uploaded Week 5 ZIP and the deferred media
audit. The ten missing second images remain scheduled for Week 6.

Repairs:

- The Canvas fallback was running onError in an effect. React Three Fiber places
  fallback content inside its canvas element; React mounts that content even when
  the browser supports WebGL. The fallback is now inert descriptive markup.
  Genuine initialization/render errors still reach the media error boundary,
  and real context-loss events still return to the image gallery.
- The capability check no longer calls WEBGL_lose_context. It caches one WebGL2
  capability result; the development noWebGL override remains available.
- Actual Chromium testing exposed a second DOM-removal error from the Drei Html
  loading portal. Loading feedback now lives in normal page HTML outside the
  Canvas, with model readiness reported by an effect. Strict Mode remains enabled.
- The browser no longer starts an MSW worker just to pass every request through.
  A narrowly scoped migration unregisters only mockServiceWorker.js and reloads
  once if that worker still controls the page. No unrelated workers are removed.
  The bundled worker was refreshed with the installed MSW CLI.
- The real Node API now calls the same exported mock resolvers directly, rather
  than fetching a fictitious mock.internal host and relying on Node interception.
  A browser checkout run reproduced fetch failed with the former bridge.
  The shared MSW resolvers, HTTP mock handlers and authoritative stock validation
  are retained, without that extra network/interceptor dependency.
  Vite serves routes and assets; /api goes to Node; /live remains a real socket.
- LiveInventory defers initial connection until after Strict Mode's probe cleanup,
  avoiding a socket being closed before its first handshake.
- jsconfig.json removes baseUrl and maps @/* directly to ./src/*.
  The matching Vite alias is unchanged.
- jsdom is pinned to 26.1.0. This removes the jsdom 31 / xmlserializer 6 engine
  mismatch. Every package-lock Node engine range was checked against 22.20.0.
  Supported Node ranges are 22.x starting at 22.20.0, or 24.x starting at 24.0.0.
  Runtime verification here used Node 24.22.1; Node 22.20 compatibility was checked
  from the complete dependency engine metadata, not by claiming a Windows run.
- Browser tests wait for settled optimistic changes before asserting persistence.
  Exact error selectors distinguish inline messages from their toast copies.
  Tests run serially because their inventory server is shared across scenarios.

Verification results and exact browser counts are recorded in VERIFICATION.md.
The earlier Week 5 statements about unavailable browser verification are historical;
the stability repair used an alternate Chromium binary with software WebGL.
No Chromium binaries, temporary test shims or node_modules are included in this ZIP.

Windows startup (from the extracted forma-week-5 folder):

```powershell
npm.cmd install
npm.cmd run dev
```

Open http://127.0.0.1:5173/products/140 and select 3D View.
Your Node 22.20.0 meets the supported range. No manual source edits are needed.
For checks: npm.cmd test, npm.cmd run lint, npm.cmd run build,
npm.cmd run build-storybook. Browser setup remains
npx.cmd playwright install chromium followed by npm.cmd run test:e2e.

The application remains a mock store. Inventory/order history resets on backend
restart. Some dependencies emit non-blocking Three.Clock/Three CJS deprecation
warnings; they are not suppressed. The 3D chunk remains lazy-loaded and triggers
Vite's large-chunk advisory. No Lighthouse score or physical-device certification
is claimed.

## Week 5 all-product 3D viewer

Every product looks up its model in `src/data/productModels.json` by product ID.
The registry records the asset path, format, camera, target, scale, rotation,
loading policy, and provenance. The gallery retains its selected thumbnail
when you switch modes. Activate the main image to toggle image zoom.
Product variants and quantity remain in the purchase
panel. Use drag or arrow keys to orbit, pinch or scroll to zoom, and Reset view
to return to the registry camera.

The 59 numbered GLBs in `public/models` are original Forma catalog
approximations generated by `scripts/build-product-models.mjs`. Product details
and proportions are simplified. The existing `basketball.gltf` is preserved.
See `reports/3d-model-audit.json` for every asset's source, size, and geometry
statistics. To add a model, add its product recipe and regenerate with
`node scripts/build-product-models.mjs` or add a separately authored asset and
its registry entry. Record the source and license and run `npm run audit:models`.
Update the expected product count in the audit when expanding the catalog.

Three.js loads local assets through GLTFLoader. React Three Fiber loads the
viewer chunk only on selection, renders on demand, and caps device pixel ratio
at 1.5. Drei supplies orbit controls. Generated meshes are indexed, batched by
material, and use baked geometry and material colors. They have no image textures,
so KTX2 offers no savings. Draco would add decoder transfer and CPU work, and
the local assets are small enough to ship directly for this benchmark. The
browser can reuse HTTP-cached bytes, while the viewer disposes its parsed scene
on unmount and aborts pending requests. Errors and WebGL context loss restore the
image gallery. Select 3D View again to retry.

Run the benchmarks sequentially for comparable results. Both start a Vite
production preview and a local API. They use installed Google Chrome via
Playwright, with mobile emulation for mobile viewports. Lighthouse tests the
initial page in mobile mode. The Playwright benchmark records browser animation
frames for the gallery and actual R3F frames for 3D interactions, along with
layout shifts and Chromium heap estimates.

```powershell
npm.cmd ci
npm.cmd run audit:models
npm.cmd test
$env:FORMA_CHROME_CHANNEL = 'chrome'
npm.cmd run test:e2e
npm.cmd run lint
npm.cmd run format:check
npm.cmd run build
npm.cmd run benchmark:mobile
npm.cmd run benchmark:lighthouse
```

Use `npx.cmd playwright install chromium` and omit `FORMA_CHROME_CHANNEL` to run
the regression suite with Playwright's Chromium. See
[the performance summary](reports/performance-summary.md) for measured results
and host limitations. The ten deferred second-image gaps remain in
`media-audit.json`.
