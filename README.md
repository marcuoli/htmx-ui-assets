# htmx-ui-assets

Shared MIT browser runtimes for [Go](https://github.com/marcuoli/go-htmx-ui) and [Rust](https://github.com/marcuoli/rust-htmx-ui), extracted from Go commit 8a6cd533819d1b1a01643eba8faea8788dca840b. The existing window.GoHTMXUI namespace and appearance storage keys are compatibility contracts.

Edit src here. Run `npm ci && npm run build && npm test` with Node 24 or newer. Review and commit dist alongside source. CI checks byte-for-byte regeneration.

Pin an immutable release commit and verify dist/manifest.json and each SHA-256 before copying compiled scripts into native adapters. Ship LICENSE and the esbuild notice. Load ui-runtime.js and ui-feedback.js for general UI. For charts load ECharts, echarts-format.js and ui-htmx-charts.js in order. Framework versions and loading, CSS generation, native components and app-specific build commands stay in each adapter. No network access is needed by the browser.

The release ZIP contains only the four minified scripts, manifest and licenses. npm is used for build tooling only.
