<img src="public/icon/96.png" width="64" height="64" alt="">

# Channel Points Collector for Twitch

Automatically claims free Channel Points bonuses while you watch Twitch. Open a stream with chat visible and leave the extension enabled. Use the toolbar switch to pause or resume collection across all Twitch tabs.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/channel-points-collector/hhceiikgmpoiliknciplimoccnihpodd)** · **[Install from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/twitch-points-claimer/)**

Reload any open Twitch tabs after installing or updating. Auto-claiming starts enabled.

![Popup with automatic claiming enabled, showing sample claim attempts and balances for two channels](store/chrome/screenshots/01-auto-claim.png)

The popup shows how many times the extension clicked a bonus button and when it last tried. Only Twitch can confirm whether points were awarded. The extension does not spend points, redeem rewards or participate in predictions.

## Reading the dashboard

The popup compares exact balances visible in chat. Up and Down include any observed change, including passive points, subscriber bonuses, refunds and spending. Use the period selector for the last hour, today, seven days or all time. Mini charts show seven days of increases. Attempts always count automatic clicks separately.

The first reading sets a baseline. Rounded balances (such as 12K), missed updates and changes while paused can leave gaps. These figures cannot identify the cause of a change or confirm what a click earned. Accounts using the same browser profile share local statistics.

| Weekly activity                                                                                           | Channel search                                                                                |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| ![Seven days of point increases for two sample channels](store/chrome/screenshots/03-weekly-activity.png) | ![Filtering sample channels by typing part of a name](store/chrome/screenshots/04-search.png) |

## Privacy and permissions

The extension runs only on `https://www.twitch.tv/*`. It uses the browser’s `storage` permission to keep your preference, channel names, click statistics, last observed balances and changes over time on this device. It has no analytics or external servers. See the [privacy policy](PRIVACY.md).

## Limitations

Changes to Twitch’s interface, hidden chat or switching channels in quick succession can cause missed bonuses. See [how detection works](docs/design.md).

This is an independent extension. Twitch does not sponsor or endorse it. Automated claiming may conflict with the [Twitch Terms of Service](https://www.twitch.tv/p/terms-of-service) or [Channel Points Acceptable Use Policy](https://legal.twitch.com/en/legal/channel-points-acceptable-use-policy/).

## Build from source

Use Node.js 24 and pnpm 10.33.0.

```sh
pnpm install --frozen-lockfile
pnpm build:all
```

| Browser | Load the unpacked extension                                                                                                                                                        |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome  | Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked** and choose `.output/chrome-mv3`.                                                                   |
| Edge    | Open `edge://extensions`, enable **Developer mode**, select **Load unpacked** and choose `.output/edge-mv3`.                                                                       |
| Firefox | Open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on** and choose `.output/firefox-mv3/manifest.json`. Firefox removes temporary installations on restart. |

## Development

Run `pnpm dev` for Chrome or `pnpm dev:firefox` for Firefox. See [Contributing](CONTRIBUTING.md) for testing and [Releases](docs/release.md) for packaging. Report vulnerabilities through the [security policy](SECURITY.md).

## Publisher and licence

Developed and published by **Dev AS** · Norwegian organisation number 920 937 160 · VAT ID NO920937160MVA

Released under the [MIT licence](LICENSE).
