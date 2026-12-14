# Submission checklist

Use the listing in the target directory and the original src/assets/coin.svg, with public/icon/128.png as the primary raster. Rebuild raster sizes with `pnpm icons`.

- Review the [privacy disclosure](../PRIVACY.md), confirm Dev AS as publisher and verify the support contact and publish the privacy policy at a stable URL. Check current dashboard requirements.
- Run the [manual checks](../docs/release.md) in each target browser. Do not market live support before confirming detection.
- Run `pnpm build && pnpm test:e2e` with Playwright Chromium installed. Inspect light.png and dark.png under test-results. These are 1280 × 800 captures of the actual popup document in a clean fixture profile. For final images capture the toolbar popup at native scale in the target browser with a neutral background. Label fixture demonstrations, remove private content and never present test activity as user results.
- Review permissions and icon legibility, verify package checksums, attach genuine screenshots and submit manually. Include source.zip for Mozilla.

Run `pnpm screenshots` with zip installed to build the Firefox layouts from the Chrome sample screenshots and package both sets. When changing the popup, update the Chrome captures and check the crop coordinates in scripts/store/screenshots.mjs.
