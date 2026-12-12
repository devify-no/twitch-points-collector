# Contributing

Use Node.js 24 and the pnpm version pinned in `package.json`. Run `pnpm install --frozen-lockfile` and start Chrome with `pnpm dev` or Firefox with `pnpm dev:firefox`.

## Project layout

- `src/entrypoints` contains the Twitch content script, background worker and popup.
- `src/features/collector` contains DOM detection and click handling. See [design notes](docs/design.md).
- `src/lib` contains message validation, local storage and counter updates.
- `src/styles` contains the popup design tokens. Run `pnpm icons` after editing `src/assets/coin.svg`.

## Testing

```sh
pnpm exec playwright install chromium
pnpm format
pnpm verify
```

Run `pnpm test` for Vitest alone. To run the Chromium extension test separately, use `pnpm build && pnpm test:e2e`. Playwright intercepts Twitch requests and serves local HTML fixtures. No Twitch account is required.

Keep selector changes narrow. Include a sanitised fixture for the bonus and a negative case for similar controls. Do not include real account details or chat messages. Describe what changed, which checks passed and which browsers you tested. Include screenshots for popup changes.
