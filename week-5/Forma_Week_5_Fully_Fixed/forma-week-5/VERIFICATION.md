# Week 5 repair verification

- Clean dependency install: npm ci --ignore-scripts completed successfully.
- Unit/integration suite: npm test — 66 passed, including all 60 original tests.
- Lint: npm run lint — passed.
- Production: npm run build — passed; lazy 3D chunk advisory remains.
- Storybook: build passed using a temporary host-only network-interface shim.
  The normal command encounters this sandbox's uv_interface_addresses restriction.
  No workaround is required by or injected into the delivered Windows source.
- Browser regression suite: 14 passed across 375px and 1440px.
- Additional touch/media/cart checks: 2 passed across those same widths.
- Total browser scenarios executed successfully: 16.

Browser testing used actual Chromium 153 with software WebGL through Playwright.
The normal Playwright browser download had failed; an alternate Chromium package
was extracted inside the authorized workspace. That binary and environment-specific
testing setup are excluded from the ZIP.

Visually inspected screenshots showed the basketball in desktop light mode and
375px dark mode. Mouse rotation, keyboard arrows, zoom buttons, reset, and touch
rotation were exercised. A touch drag changed the canvas screenshot, and quantity
selection survived media switching and adding to the cart. Touch pinch behavior
uses OrbitControls but was not independently measured on a physical touchscreen.

The browser suite also passed:

- Image fallback when WebGL is deliberately disabled.
- Recovery from genuine WEBGL_lose_context test events.
- Recovery from a deliberately missing model.
- Model requests deferred until 3D View is selected.
- Two-tab inventory updates and forced reconnect with shipping input preserved.
- Catalog search/category filtering/grid-list navigation.
- Variant separation, stock limits and settled-cart persistence.
- Shipping validation, failed payment, retry, confirmation and successful clearing.

The passing checkout run follows a repair to the backend's former mock.internal
fetch/interception bridge. Node and MSW now reuse the same resolvers directly.
No browser runtime exceptions occurred in the repaired viewer's normal interaction
check. Deliberate failure tests naturally produce their expected failure logs.
An aborted first product request under React Strict Mode and upstream Three.Clock
deprecation warnings are non-blocking; errors are not globally suppressed.

Media audit: all referenced images decode; 50/60 products have two distinct images.
The known ten gaps remain deferred to Week 6. The strict audit intentionally fails
until those gaps are completed; it is not claimed as an all-products pass.
The local basketball glTF parsed successfully in Three.js and rendered in Chromium.

Runtime used here: Node 24.22.1. Supported engines: ^22.20.0 || ^24.0.0.
Every locked dependency's declared Node engine accepts 22.20.0.
Actual execution on Windows/physical mobile hardware was not performed.

Changed files:

- src/components/media/Product3DViewer.jsx, mediaSupport.js
- src/components/media/viewerControls.js, CanvasFallback.test.js (new)
- src/main.jsx
- src/mocks/retireMockWorker.js and retireMockWorker.test.js (new)
- src/mocks/handlers.js and requestDispatch.test.js (new)
- server/index.js
- src/realtime/LiveInventory.jsx, src/styles.css
- jsconfig.json, eslint.config.js, playwright.config.js
- package.json, package-lock.json, public/mockServiceWorker.js
- e2e/media.spec.js, e2e/store.spec.js
- README.md and this report

The original ZIP, models, product images and media audit gap list were preserved.
No Git repository, GitHub push, or Week 6 implementation was added.
