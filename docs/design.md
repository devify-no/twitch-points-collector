# How collection works

## Finding the free bonus

The [collector](../src/features/collector/collector.ts) scans the page once when enabled. A MutationObserver then checks inserted subtrees for new Channel Points summaries and drops detached summaries as Twitch navigates between channels. A second observer watches changes inside those summaries. Pausing collection disconnects both observers.

The [selectors](../src/features/collector/selectors.ts) require a single `.community-points-summary` containing one `.claimable-bonus__icon` inside an actionable button. The collector ignores labels and colours. The [fixture](../tests/fixtures/channel.html) includes a reward button and a lookalike to test this distinction.

The collector marks each button before clicking it. It skips replacement buttons that appear within five seconds to avoid repeated clicks during a redraw. This can miss a bonus after a quick channel change. Reusing the same button or changing visibility outside the observed summary can also prevent detection.

## Counting attempts

Each click produces a random attempt ID. The background script checks the sender, frame, origin and message format, then serialises writes across tabs. The background derives a channel name from either `/<channel>` or `/moderator/<channel>` in the sender URL. Unrecognised paths count toward the total only. The first new click upgrades the unversioned statistics payload to version 2 without assigning historical clicks to channels. The storage key stays the same. Each update reads the stored total and saves the new total, timestamp and last 32 IDs together.

If a response is lost, the content script resends the same ID once after 250 ms. The background script recognises recent IDs even after a restart. Retrying a message never repeats the click. If both deliveries fail, the popup may undercount.

The popup reads local storage and subscribes to changes. The counter measures automatic clicks. It cannot confirm how many points Twitch credited.
