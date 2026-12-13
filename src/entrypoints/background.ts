import { channelFromUrl } from "../lib/channels";
import { stats } from "../lib/storage";
import { message, recorder } from "../lib/state";
export default defineBackground(() => {
  const record = recorder(
    () => stats.getValue(),
    (s) => stats.setValue(s),
  );
  browser.runtime.onMessage.addListener((data, sender, reply) => {
    if (
      sender.id !== browser.runtime.id ||
      !sender.tab ||
      sender.frameId !== 0 ||
      !sender.url?.startsWith("https://www.twitch.tv/") ||
      !message(data)
    )
      return;
    void record(data.id, channelFromUrl(sender.url)).then(
      () => reply(true),
      () => reply(false),
    );
    return true;
  });
});
