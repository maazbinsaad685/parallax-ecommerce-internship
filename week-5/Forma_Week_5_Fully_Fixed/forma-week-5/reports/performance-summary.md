# Week 5 performance and verification

## Test environment

- 22 November 2026 at 23:05 PKT. Windows 10.0.26200, Intel(R) Core(TM) i7-10850H CPU @ 2.70GHz, Node v24.15.0.
- Chrome 157.0.8103.80 via Playwright in headless mode. Mobile and tablet scenarios use viewport and touch emulation at device scale factor 2. Desktop runs at device scale factor 1. The viewer limits rendering DPR to 1.5.
- Both benchmarks use the Vite production build and the local Node API. Lighthouse applies its default mobile simulation and audits the gallery entry state. The Playwright benchmark exercises the gallery and the interactive viewer.
- Physical-device testing was unavailable. FPS and heap values describe this desktop Chrome session.

## Chromium gallery and interactive 3D

Gallery FPS comes from browser animation-frame timestamps during a 10-second thumbnail scenario. Products with one source image run the same 10-second observation without cycling thumbnails. Rotation and zoom each run for 10 seconds and use timestamps from React Three Fiber frame callbacks. Minimum FPS is the reciprocal of the slowest interval. The raw report includes frame count, standard deviation, p95 frame time, and intervals above 25 ms.

| Viewport   | Product                                   | Gallery avg / min FPS | Rotation avg / min FPS | Zoom avg / min FPS | First 3D frame (ms) | Page CLS through return to gallery | Result |
| ---------- | ----------------------------------------- | --------------------: | ---------------------: | -----------------: | ------------------: | ---------------------------------: | ------ |
| 375 × 812  | Apple MacBook Pro 14 Inch Space Grey (78) |           60.1 / 57.5 |            60.1 / 57.5 |        60.1 / 57.1 |                 529 |                             0.0000 | pass   |
| 375 × 812  | Basketball (140)                          |           60.1 / 58.5 |            60.1 / 57.1 |        60.1 / 58.5 |                 474 |                             0.0000 | pass   |
| 375 × 812  | Decoration Swing (43)                     |           60.1 / 57.5 |            60.1 / 57.5 |        60.1 / 57.8 |                 490 |                             0.0000 | pass   |
| 375 × 812  | House Showpiece Plant (45)                |           60.1 / 57.8 |            60.1 / 57.1 |        60.1 / 57.8 |                 513 |                             0.0000 | pass   |
| 390 × 844  | Black Sun Glasses (154)                   |           60.1 / 57.5 |            60.1 / 57.1 |        60.1 / 56.5 |                 551 |                             0.0000 | pass   |
| 430 × 932  | Basketball (140)                          |           60.1 / 58.1 |            60.1 / 57.5 |        60.1 / 57.5 |                 517 |                             0.0000 | pass   |
| 768 × 1024 | Annibale Colombo Bed (11)                 |           60.1 / 57.8 |            60.1 / 56.2 |        60.1 / 52.1 |                 493 |                             0.0000 | pass   |
| 1440 × 900 | Family Tree Photo Frame (44)              |           60.1 / 56.5 |            60.1 / 57.5 |        60.1 / 57.1 |                 476 |                             0.0000 | pass   |

The heaviest assets by file size were Basketball (140, 401,866 bytes), Decoration Swing (43, 260,344 bytes), House Showpiece Plant (45, 258,480 bytes). Each was exercised at 375 × 812. Every passing scenario confirmed zero model requests before selecting **3D View**, the expected model request after selection, a stable media frame, and viewer removal when returning to images.

The raw report records cumulative CLS at navigation, image decode, gallery interaction, viewer readiness, viewer disposal, after switching products, and on return to the catalog. It uses a `PerformanceObserver` for layout shifts and the standard five-second maximum session window, excluding entries attributed to recent input. Raw entries retain the recent-input flag. First-frame timing includes viewer startup, asset fetch, parsing, and the first scheduled draw.

[Full browser measurements](mobile-performance.json) · [Gallery and viewer captures](viewer-screenshots/)

## Chromium JavaScript heap

Values are MiB of used JavaScript heap from `performance.memory`. They include retained application and browser JavaScript state. Garbage collection is left to Chromium. These samples provide a comparison across navigation phases and cannot quantify native GPU allocations.

| Viewport   | Product ID | Initial | Model loaded | Viewer removed | After switching products | Returned to catalog |
| ---------- | ---------: | ------: | -----------: | -------------: | -----------------------: | ------------------: |
| 375 × 812  |         78 |    3.10 |        10.69 |           9.40 |                    12.85 |               14.56 |
| 375 × 812  |        140 |    3.09 |        11.96 |           9.14 |                    11.78 |               13.53 |
| 375 × 812  |         43 |    3.09 |        11.21 |           9.32 |                    13.38 |               14.91 |
| 375 × 812  |         45 |    3.02 |         9.61 |           9.55 |                    14.03 |               15.60 |
| 390 × 844  |        154 |    3.09 |        10.48 |           9.31 |                    11.37 |               13.12 |
| 430 × 932  |        140 |    3.10 |        12.09 |           9.68 |                    12.99 |               14.71 |
| 768 × 1024 |         11 |    3.02 |         9.00 |           9.28 |                    16.58 |               17.77 |
| 1440 × 900 |         44 |    2.99 |        10.71 |           9.47 |                    15.92 |               17.36 |

## Production Lighthouse mobile

| Product                   | Performance | Accessibility | Best practices | SEO | FCP (ms) | LCP (ms) | TBT (ms) |    CLS | Speed Index (ms) | Result |
| ------------------------- | ----------: | ------------: | -------------: | --: | -------: | -------: | -------: | -----: | ---------------: | ------ |
| MacBook Pro 14-inch (78)  |          99 |           100 |            100 |  92 |      776 |     2056 |       13 | 0.0000 |             1009 | pass   |
| Black Sun Glasses (154)   |          98 |           100 |            100 |  92 |      771 |     2164 |       98 | 0.0000 |              963 | pass   |
| Basketball (140)          |          99 |           100 |            100 |  92 |      779 |     1911 |       85 | 0.0000 |              979 | pass   |
| Annibale Colombo Bed (11) |          99 |           100 |            100 |  92 |      776 |     2128 |       25 | 0.0000 |              997 | pass   |

The bed initially measured CLS 0.1275 when the loading state changed the footer position. Reserving the product layout and explicitly sizing thumbnails resolved that shift in the subsequent run. A later MacBook run measured TBT of about 225 ms. Lighthouse attributed long tasks to the entry script and reported about 56 kB of unused entry JavaScript. Catalog, cart, and checkout now load as separate route chunks.

[Raw Lighthouse reports and earlier runs](lighthouse-results/) · [Final Lighthouse results](lighthouse-results/summary.json)

## Model audit and build

- 60/60 models passed local parsing, identity, bounds, framing and duplicate-file checks. The full audit lists each product, its existing image URLs, the model source and license, and per-file bytes, triangles and draw calls. [Full model inventory](3d-model-audit.json)
- Created 59 procedural GLBs. The generated files range from 11,024 to 260,344 bytes, with up to 14,016 triangles and 6 mesh draw calls. The preserved Basketball is 401,866 bytes. Total model storage is 4,612,758 bytes.
- Merged primitives by material and indexed vertices. Simplified laptop keys and small frame details to reduce geometry. GLBs use material colors without bitmap textures.
- Added Lighthouse 13.6.0 as the only new direct dependency. Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, and Playwright 1.64.1 were already present. Locked package engine ranges accepted Node 22.20.0 and 24.0.0. Execution used Node 24.15.0. [Lighthouse package metadata](https://github.com/GoogleChrome/lighthouse/blob/v13.6.0/package.json)
- `npm ci`, the model audit, ESLint, Prettier, the production build, and the Storybook build passed. Vitest passed 68 unit and integration tests in 17 files.
- The final Playwright regression passed 42 tests. Eight checks were intentionally skipped because the full product-coverage and input tests each run in one Chromium project. The browser rendered and verified the requested model on all 60 product pages.
- All eight gallery and 3D benchmark scenarios and all four Lighthouse pages passed their configured checks. CLS was 0 through the gallery and 3D phases in each scenario. The maximum across all phases, including subsequent product navigation, was 0.0108.
- Visually reviewed the mobile MacBook gallery and model, mobile sunglasses and Basketball, the tablet bed, and the desktop family-tree gallery and model. All 60 model files in the production build match their local sources byte for byte.
- The final build reports a 303.20 kB main chunk (92.42 kB gzip), plus shared chunks. The lazy viewer is 982.10 kB (261.07 kB gzip). The MacBook model went from 242,032 bytes in the first generated pass to 73,976 bytes after simplifying keyboard geometry.

## Limits

- The 59 new models are simplified product-specific approximations. The gallery remains the reference for fine finish, markings and exact appearance. The ten already-audited second-image gaps remain deferred to Week 6.
- Physical mobile GPU performance, browser-specific behavior outside Chromium, and native/GPU memory remain unmeasured. Timing and Lighthouse scores can vary with the host workload.
- Vite reports a large lazy viewer chunk. It is fetched on 3D selection. The clean npm install reported eight moderate dependency advisories.
