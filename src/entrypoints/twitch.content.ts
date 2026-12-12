import { collector } from "../features/collector/collector";
import { enabled } from "../lib/storage";
import { observe } from "../lib/state";

export default defineContentScript({
  matches: ["https://www.twitch.tv/*"],
  main(ctx) {
    async function reportAttempt() {
      const payload = { type: "attempt", id: crypto.randomUUID() };
      const send = async () => {
        try {
          return await browser.runtime.sendMessage(payload);
        } catch {
          return false;
        }
      };
      if ((await send()) === true || !ctx.isValid) return;
      ctx.setTimeout(async () => {
        if ((await send()) !== true)
          console.warn(
            "Channel Points Collector could not confirm the counter update.",
          );
      }, 250);
    }
    const tracker = collector(
      document,
      () => {
        void reportAttempt();
      },
      () => ctx.isValid,
    );
    const stop = observe(
      enabled,
      (v) => tracker.enable(v === true),
      () => tracker.enable(false),
    );
    ctx.onInvalidated(() => {
      tracker.enable(false);
      stop();
    });
  },
});
