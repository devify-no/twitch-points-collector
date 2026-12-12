# Channel Points Collector for Twitch

Developer and publisher — Dev AS (NO920937160MVA)

**Short description**

Automatically claim free Channel Points bonuses in Twitch chat and review your local claim attempts.

**Full description**

Open a Twitch stream with chat visible. The extension clicks recognised free bonus buttons automatically by default. Automation may conflict with Twitch’s terms.

Pause auto-claiming across tabs at any time. The popup shows the number and time of automatic attempts. Twitch determines whether points are awarded. Interface changes can prevent detection.

Independent project. No affiliation with Twitch.

**Suggested category** — Other

**Single purpose and privacy**

Automatically claim free bonuses. Local storage saves preferences, attempt statistics and up to 32 random click IDs to prevent duplicate counts. The content script needs https://www.twitch.tv/* to locate the chat control as viewers switch channels. No personal data collection, remote code, tracking or data transfer.

**Reviewer notes**

Install the Firefox MV3 package using the [README](../../README.md). Check the initial zero count, toggle auto-claiming and reopen the popup. Follow [manual checks](../../docs/release.md) when a bonus appears. No extension account is required. Review the controlled fixture suite without a Twitch login using `pnpm test`. The Playwright suite targets Chromium.

**Assets**

Use the recommended 1280 × 800 resolution. Include both themes. Follow the [shared checklist](../README.md) for branding, privacy, screenshots and submission.
