# Forma — E-Commerce Internship Project

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Week 1 — Product Catalog](#week-1--product-catalog)
4. [Week 2 — Product Details and XState Cart](#week-2--product-details-and-xstate-cart)
5. [Week 3 — Optimistic UI and Checkout](#week-3--optimistic-ui-and-checkout)
6. [Week 4 — Real-Time WebSockets](#week-4--real-time-websockets)
7. [Installation and Setup](#installation-and-setup)
8. [Running the Application](#running-the-application)
9. [Testing and Validation](#testing-and-validation)
10. [Project Structure](#project-structure)
11. [Demo Limitations](#demo-limitations)
12. [Deployment](#deployment)

---

## Overview

Forma is a multi-week e-commerce storefront developed as part of the Parallax Labs Frontend Developer Internship.

The project is built using React and Vite with JavaScript. It includes a responsive product catalog, product details, shopping cart, multi-step checkout, optimistic cart updates, and real-time inventory synchronization using WebSockets.

The application uses mock product data, a simulated API, and demonstration payment scenarios. It does not process real payments.

### Project Milestones

| Week | Main Deliverable | Implementation |
|---|---|---|
| Week 1 | Product Catalog | Search, filters, sorting, themes and Storybook |
| Week 2 | Product Details and Cart | XState cart, product gallery and checkout |
| Week 3 | Optimistic UI and Checkout | Immediate cart updates, rollback and validation |
| Week 4 | Real-Time WebSockets | Shared inventory, reconnection and connection status |

## Tech Stack

**Frontend**
- React 19
- Vite 8
- JavaScript
- Tailwind CSS 4
- React Router 7
- TanStack React Query
- XState 5
- Lucide React

**Backend and Real-Time Communication**
- Node.js
- WebSocket (`ws`)
- MSW
- Native Browser WebSocket API

**Development and Testing**
- Vitest
- Playwright
- Storybook
- ESLint
- Prettier

Exact dependency versions are recorded in `package-lock.json`.

---

## Week 1 — Product Catalog

The first week focused on creating the storefront and product catalog.

### Implemented Features

- React and Vite setup with JavaScript and the `@/` source alias.
- Tailwind CSS v4 configuration.
- Responsive catalog containing 60 products across seven categories.
- Product search and category filtering.
- Combined filters and sorting.
- Grid and list layouts.
- Light and dark themes.
- Product loading skeletons and error handling.
- Mock API using MSW.
- Product details route.
- Cart and checkout preview routes.
- Reusable UI components.
- Storybook documentation for Button, Input and ProductCard.
- Four SVG wireframes.
- Keyboard focus styles, semantic controls and reduced-motion support.

### Mock API

| Request | Result |
|---|---|
| `GET /api/products` | Returns 60 products |
| `GET /api/products/:id` | Returns product details or 404 |
| `GET /api/products?error=1` | Returns a simulated 503 error |

The mock API uses local product data. It does not depend on DummyJSON at runtime.

---

## Week 2 — Product Details and XState Cart

Week 2 extended the existing catalog with product details, cart functionality and checkout.

### Implemented Features

- Product details fetched using TanStack React Query.
- Product image gallery with thumbnail selection.
- Keyboard navigation using arrow keys, Home and End.
- Product variants and quantity controls.
- Add-to-cart functionality.
- Cart merging for identical product and variant combinations.
- Quantity and stock validation.
- Cart persistence using localStorage.
- Remove items and update quantities.
- Cart totals and order summary.
- Toast notifications for successful and failed actions.
- XState v5 checkout flow.

### Checkout Flow

`Cart → Shipping → Payment → Submitting → Confirmation`

Checkout includes:
- Shipping form validation.
- Required-field validation.
- Email and phone validation.
- Mock payment success and failure scenarios.
- Payment retry.
- Duplicate submission prevention.
- Order confirmation with order ID.
- Cart clearing only after successful order submission.

### Payment Limitations

Payments are simulated for demonstration purposes.

No actual card information is collected, no payment gateway is connected, and no real charges are made.

### Week 2 Verification

The Week 2 documentation reported:
- 29 unit/API/state-machine tests passed.
- Production build passed.
- Lint passed.
- Storybook build was blocked by a host network-interface error.
- Browser verification was not claimed as complete.

---

## Week 3 — Optimistic UI and Checkout

Week 3 introduced optimistic cart updates and improved checkout validation.

### Optimistic Cart Updates

- Cart actions update the UI immediately.
- Requests are sent to the mock API.
- Requests are serialized through a queue.
- The last confirmed cart snapshot is retained.
- Failed actions are removed and the cart is rolled back.
- Later valid actions are replayed after rollback.
- Invalid dependent changes are rejected.
- A saving indicator provides feedback.
- Checkout waits for pending cart changes to settle.

### Testing Rollback

Open the browser Developer Tools Console and execute:

```javascript
sessionStorage.setItem('forma-fail-next-cart', '1');
```

Then add, remove or update a cart item.

The UI updates immediately. The simulated API failure triggers rollback and an error notification.

### Checkout Validation

The checkout flow remains:

`Cart → Shipping → Payment → Confirmation`

It includes:
- Quantity and stock validation.
- Shipping field validation.
- Email and phone validation.
- Payment success and failure scenarios.
- Payment retry.
- Duplicate submission prevention.
- Server-side stock validation.
- Cart clearing only after successful order submission.

### Week 3 Verification

The Week 3 verification reported:
- 40 unit/API tests passed.
- Lint passed.
- Production build passed.
- Playwright tests were configured for 320, 375, 768, 1024 and 1440 pixel widths.
- Browser execution was attempted but Chromium was unavailable.
- Storybook build was blocked by a host network-interface error.

Browser-level verification was therefore not claimed as complete.

---

## Week 4 — Real-Time WebSockets

Week 4 extends the existing application with real-time inventory synchronization.

The frontend, cart, checkout and previous features are retained.

### 1. WebSocket Architecture

A Node.js HTTP service runs on:

`127.0.0.1:3001`

The service owns the shared session inventory and orders.

The frontend communicates with the backend through the Vite proxy.

Native browser WebSockets connect through:

`/live`

The Node.js WebSocket server broadcasts versioned inventory snapshots to connected clients.

### 2. Real-Time Inventory Synchronization

- The server maintains shared inventory.
- Inventory changes are broadcast to connected browser tabs.
- All connected clients receive updated stock information.
- A complete inventory snapshot is sent on initial connection.
- Reconnecting clients receive the latest snapshot.
- Duplicate or older inventory versions are ignored.
- Product caches are reconciled with the latest accepted stock.
- Inventory changes do not automatically delete cart items.

### 3. WebSocket Reconnection

The client handles unexpected socket disconnections using exponential backoff with jitter.

The approximate retry intervals are:

| Retry | Delay |
|---|---:|
| 1 | 1 second |
| 2 | 2 seconds |
| 3 | 4 seconds |
| 4 | 8 seconds |
| Maximum | 30 seconds |

Additional behavior:
- Retry attempts reset after a successful connection.
- Reconnection receives a fresh inventory snapshot.
- Intentional component unmounting cancels timers and listeners.
- Invalid messages are rejected.
- Old inventory versions are ignored.

### 4. Connection Status Indicator

The application header displays the WebSocket connection status.

| Status | Meaning |
|---|---|
| Connecting | Establishing a connection |
| Connected | WebSocket is connected |
| Reconnecting | Attempting to reconnect |
| Disconnected | Connection is unavailable |

### 5. Checkout During Socket Disconnection

The application handles WebSocket disconnections without clearing the user's cart or checkout information.

- Cart information is preserved.
- Shipping information is preserved.
- Payment state is preserved.
- Reconnection does not automatically submit an order.
- The HTTP order API checks current inventory before accepting an order.
- Insufficient stock causes the order to be rejected.
- Users can retry or navigate back.
- Duplicate order request IDs prevent repeated successful deductions during the active session.

Checkout can proceed without a live WebSocket connection when the HTTP order API remains available. Final stock validation is performed by the server.

### 6. Two-Tab Synchronization Demonstration

Follow these steps to test real-time inventory synchronization:

1. Start the application.
2. Open `/products/11` in two browser tabs.
3. Wait until both tabs show `Connected`.
4. In Tab A, expand the development Inventory Test Tools.
5. Set Product ID to `11`.
6. Change the stock value to `12`.
7. Click **Set shared stock**.
8. Observe that both tabs update their stock without refreshing.
9. Click **Disconnect socket** in Tab A.
10. Observe the Reconnecting and Connected states.
11. Change stock in Tab B while Tab A reconnects.
12. Verify that Tab A receives the latest inventory snapshot.

### 7. Checkout Disconnection Demonstration

1. Add a product to the cart.
2. Start checkout.
3. Enter shipping information.
4. Force a WebSocket disconnection.
5. Verify that the entered information remains.
6. While on the payment step, change the product stock to zero in another tab.
7. Verify that the cart displays a stock warning.
8. Attempt to submit the order.
9. Verify that the server rejects the order because stock is insufficient.
10. Restore stock and retry checkout.

### 8. Inventory and Order Validation

The server validates inventory before accepting orders.

- Stock is checked against authoritative server inventory.
- Inventory deduction happens atomically.
- Successful order submissions broadcast updated stock.
- Repeated order request IDs return the same order instead of deducting stock again.
- Invalid inventory inputs are rejected.

Inventory and order history are held in memory and reset when the Node.js service restarts.

### Week 4 Verification

The Week 4 verification reported:

- 49 automated tests passed.
- Existing 40 tests were retained.
- New tests cover WebSocket message validation and ordering.
- Reconnection delay, jitter and retry cap are tested.
- Retry reset and cleanup are tested.
- Checkout preservation during socket disconnection is tested.
- Multiple WebSocket clients are tested.
- Shared inventory broadcasts are tested.
- Fresh inventory snapshots are tested.
- Order idempotency and insufficient-stock rejection are tested.
- Lint passed.
- Production build passed.

**Browser testing limitation:**

Playwright tests are included, including a two-tab synchronization scenario. However, Chromium installation failed in the earlier verification environment. Browser tests could not successfully launch, so browser-level verification is not claimed as complete.

### Week 4 Files

Created:
- `server/index.js`
- `src/realtime/connection.js`
- `src/realtime/connection.test.js`
- `src/realtime/LiveInventory.jsx`
- `src/realtime/stockCache.js`
- `src/realtime/server.test.js`
- `e2e/realtime.spec.js`

Updated:
- MSW handlers and browser routing.
- Cart utilities and optimistic queue.
- Cart context.
- Checkout validation and interface.
- Product fetching.
- Header connection indicator.
- Cart stock warnings.
- Styles.
- Vite and Playwright configuration.
- Package manifests.

---

## Installation and Setup

### Requirements

- Node.js 22.13 or newer.
- npm.
- VS Code or another code editor.

Node.js 22.13 or newer or Node.js 24 is recommended for this project.

### Install Dependencies

Open the project folder containing `package.json` in VS Code.

Open the integrated terminal and run:

```powershell
npm.cmd install
```

### Running the Application

Start the frontend and backend together:

```powershell
npm.cmd run dev
```

The development command starts both services.

Open:

`http://127.0.0.1:5173/`

The frontend runs on port `5173`, while the Node.js API and WebSocket server run on port `3001`.

Stop the processes using `Ctrl + C`.

### Running Services Separately

Backend:

```powershell
npm.cmd run server
```

Frontend:

```powershell
npx.cmd vite
```

Keep both terminals running.

---

## Testing and Validation

Run the automated test suite:

```powershell
npm.cmd test
```

Run ESLint:

```powershell
npm.cmd run lint
```

Create a production build:

```powershell
npm.cmd run build
```

Run Playwright browser tests:

```powershell
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Run Storybook:

```powershell
npm.cmd run storybook
```

Build Storybook:

```powershell
npm.cmd run build-storybook
```

### Verification Notes

The Week 4 verification reported 49 passing automated tests, successful linting and a successful production build.

Chromium installation and browser execution were not completed in the earlier environment. Run the Playwright commands locally to perform browser-level verification.

Storybook build was also blocked by a host network-interface error in the earlier environment.

Do not interpret these unsuccessful environment-dependent checks as passing tests.

---

## Project Structure

| Folder / File | Purpose |
|---|---|
| `src/components/` | Reusable storefront components |
| `src/components/ui/` | Button, Input and Skeleton components |
| `src/pages/` | Catalog, Product Details, Cart and Checkout |
| `src/layouts/` | Shared application layout |
| `src/hooks/` | Product and theme hooks |
| `src/data/` | Local product data |
| `src/mocks/` | MSW setup and API handlers |
| `src/state/` | Cart and checkout state machines |
| `src/realtime/` | WebSocket connection and inventory synchronization |
| `src/utils/` | Cart, shipping and notification utilities |
| `public/images/` | Local product images |
| `server/` | Node.js API and WebSocket server |
| `e2e/` | Playwright browser tests |
| `.storybook/` | Storybook configuration |
| `docs/` | Verification documents and wireframes |

---

## Demo Limitations

Forma is an internship demonstration project, not a production-ready commercial storefront.

- Product data, prices, ratings and inventory are demonstration data.
- Payment is simulated; no real payments are processed.
- Inventory and order history are stored in memory.
- Restarting the Node.js server resets its inventory and order history.
- Cart information is persisted separately in localStorage.
- Checkout progress is not saved across page reloads.
- The mock API is not a production backend.
- WebSocket synchronization requires the Node.js server to be running.
- Browser-level Playwright verification remains outstanding in the earlier validation environment.
- Development inventory controls are not intended for production use.

The project does not claim WCAG certification or a Lighthouse score of 100.

---

## Deployment

A static frontend alone cannot provide the WebSocket and order services.

The Node.js backend must be deployed alongside the frontend.

Deployment requirements:

- Deploy the Node.js API and WebSocket server.
- Configure a reverse proxy for `/api` and `/live`.
- Enable WebSocket upgrade headers.
- Use HTTPS and WSS in production.
- Configure `VITE_WS_URL` if a separate WebSocket URL is required.
- Configure the HTTP API to use the appropriate same-origin `/api` route.
- Configure the backend bind address for the hosting platform.
- Persist inventory and order data using a database before production use.
- Add authentication and appropriate security controls before real-world use.

The current implementation is designed for local development and demonstration.

---

## Data and Images

Product names, descriptions, sample prices and images were adapted from [DummyJSON](https://dummyjson.com/).

The selected dataset is stored locally, and product thumbnails are bundled with the project. There is no runtime dependency on DummyJSON.

Product claims, stock and prices are fictional demonstrations and are not verified commercial information. Brand names belong to their respective owners.

---

**Project:** Forma E-Commerce Store  
**Program:** Parallax Labs Frontend Developer Internship  
**Technology:** React, Vite, JavaScript, XState and WebSockets  
**Completed Milestones:** Weeks 1–4