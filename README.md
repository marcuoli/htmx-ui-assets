# htmx-ui-assets

Shared frontend dependencies, build tools and compiled browser assets for
[Go](https://github.com/marcuoli/go-htmx-ui) and [Rust](https://github.com/marcuoli/rust-htmx-ui).
Consumers pin one release and embed selected snapshots. No browser requests to a CDN are needed.

## Updating dependencies

Change exact pins in package.json, regenerate package-lock.json and review the upstream
licenses and advisories. Keep the official Go esbuild API in go.mod and standalone
Tailwind downloads in frontendbuild/tailwind.json aligned with npm. Tests enforce
both pairs. Check the official registry with `npm run check:versions`, which tracks
stable HTMX 2 and 4 separately. Use Node 24+ and Go 1.27.5.

```sh
npm ci --ignore-scripts
npm audit
npm run build
npm test
go test ./...
go vet ./...
```

Commit the reviewed dist outputs with their inputs. CI regenerates the assets and checks
for drift. The release ZIP contains compiled scripts, metadata and licenses only.
Build tools are retrieved through the tagged repository or the Go module.
The lockfile records the full npm graph. dist/vendor.json records direct pins and
SHA-256 for every approved dist/frameworks file. dist/manifest.json covers the four
shared scripts from src and the compiler notice. Verify both before embedding.

## Selecting assets

- Go uses the official HTMX 2 core or opt-in HTMX 4 with its Alpine compatibility
  extension, plus standard Alpine. Only HTMX 2 supports the optional WebSocket script.
- Rust selects ui-core.js or ui-core-ws.js, which keep HTMX 2 and Alpine CSP private.
  Include frontend-LICENSES.txt alongside the private bundle.
- Both use ui-runtime.js and ui-feedback.js. For charts load ECharts, echarts-format.js
  and ui-htmx-charts.js in order. Preserve the corresponding notices.
- The window.GoHTMXUI namespace and storage keys remain stable. The shared runtimes
  originated in Go 8a6cd53 and the private bundles in Rust 8f84064.

## Build tools

With dependencies installed, run `node tools/js.mjs --input FILE --output FILE`
for standalone browser scripts. Use explicit globalThis exports. Static imports are
rejected. The compiler emits isolated minified ES2020 without maps.
Use `node tools/css.mjs --input FILE --output FILE` for Tailwind or add `--esbuild`
for plain adapter CSS. Stage adapters beneath the npm root so CSS imports resolve.
From the adapter directory, run `node ../tools/styles.mjs OUTPUT` to compile
styles/components.css, themes.json, layout.css and feedback.css.
The Go frontendbuild package provides native JS and verified standalone Tailwind
compilation without a Node runtime in consuming applications.
