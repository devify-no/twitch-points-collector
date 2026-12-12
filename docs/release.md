# Releasing

1. Review the [changelog](../CHANGELOG.md) and update the semantic version in `package.json`. Keep the Firefox extension ID unchanged.
2. Run `pnpm verify` and `pnpm package`. Inspect the permissions and contents of each ZIP in `.output`.
3. Test the unpacked builds in Chrome, Edge and Firefox. Check chat recreation, theatre mode, channel switching, keyboard navigation and pausing across tabs. Verify that only free bonuses trigger clicks and that the counter survives reopening the popup.
4. Commit the release and push a matching version tag, such as `v0.1.0`. The [release workflow](../.github/workflows/release.yml) checks the version, runs CI and publishes the three browser ZIPs, source archive, sizes and SHA-256 checksums to GitHub Releases.
5. Download the assets into one directory and run `sha256sum -c SHA256SUMS` on Linux or `shasum -a 256 -c SHA256SUMS` on macOS.

Browser store submissions are manual. Review the [submission checklist](../store/README.md) and current platform policies before submitting.
