# Privacy policy

Dev AS (Norwegian organisation number 920 937 160, VAT ID NO920937160MVA) develops and publishes Channel Points Collector for Twitch.

The extension reads visible interface structure on www.twitch.tv to identify a free bonus button. When enabled (the default), it automatically clicks that button. Twitch handles that action under its own policies.

The browser's local extension storage holds an enabled flag, a total attempt count, the most recent attempt time and storage version metadata. It also keeps the last 32 random attempt IDs to avoid counting retries twice. Each ID identifies one click and contains no account or channel information. These settings and records support the switch and statistics across tabs and restarts. The background script checks the sending tab's origin in memory. For recognised channels (including Mod View), it saves channel names, automatic attempt counts and last click times locally. While enabled it also reads visible exact point balances, even without clicks. It stores the last observed balance and time, cumulative increases and decreases, and up to 60 minute buckets and seven daily buckets per channel. Older buckets are pruned on the next balance change for that channel. Statistics are shared across Twitch accounts in this browser profile. These can reveal which channels you watch to anyone using this browser profile. It does not save full URLs, chat, viewer identity, credentials or a log of page visits. The extension sends nothing to a server and has no analytics or sync.

Pause auto-claiming to stop observing and counting. Remove the extension to clear its local settings and statistics. Reinstalling starts with auto-claiming enabled and zero attempts.
