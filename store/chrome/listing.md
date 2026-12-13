# Channel Points Collector for Twitch

Developer and publisher — Dev AS (NO920937160MVA)

**Short description**

Automatically claim free Channel Points bonuses in Twitch chat and review your local claim attempts.

**Full description**

Open a Twitch stream with chat visible. The extension clicks recognised free bonus buttons automatically by default. Automation may conflict with Twitch’s terms.

Pause auto-claiming across tabs at any time. Sort channels by name, automatic attempts or last click. Automatic clicks in Mod View count toward the same channel. Search appears at five channels. Review last seen balances and observed increases and decreases by hour, day, week or all time. Rounded balances and missed updates can leave gaps. Twitch determines whether points are awarded. Interface changes can prevent detection.

Independent project. No affiliation with Twitch.

**Suggested category** — Workflow & Planning

**Single purpose and privacy**

Automatically claim free bonuses. Local storage saves preferences, channel names with attempt counts and last click times, overall totals, visible balances, timestamps, minute and daily changes even without clicks, and up to 32 random click IDs to prevent duplicate counts. The content script needs https://www.twitch.tv/* to locate the chat control as viewers switch channels. All statistics stay on the device. No analytics, remote code or data transfer.

**Reviewer notes**

Install the Chrome MV3 package using the [README](../../README.md). Check the initial zero count, toggle auto-claiming and reopen the popup. Follow [manual checks](../../docs/release.md) when a bonus appears. No extension account is required. Review the controlled fixture suite without a Twitch login using `pnpm test`. The Playwright suite targets Chromium.

**Assets**

Supply 1–5 screenshots at 1280 × 800 or 640 × 400. Follow the [shared checklist](../README.md) for branding, privacy, screenshots and submission.
