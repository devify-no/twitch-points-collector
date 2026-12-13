import { channelFromUrl } from "../lib/channels";
import { pointRecorder, isSample } from "../lib/points";
import { stats, points, enabled } from "../lib/storage";
import { message, recorder } from "../lib/state";
export default defineBackground(() => {
  const record = recorder(
    () => stats.getValue(),
    (s) => stats.setValue(s),
  );
  const savePoints = pointRecorder(
    () => points.getValue(),
    (rows) => points.setValue(rows),
  );
  browser.runtime.onMessage.addListener((data, sender, reply) => {
    if (
      sender.id !== browser.runtime.id ||
      !sender.tab ||
      sender.frameId !== 0 ||
      !sender.url?.startsWith("https://www.twitch.tv/")
    )
      return;
    const name = channelFromUrl(sender.url);
    const job = message(data)
      ? record(data.id, name).then(() => true)
      : isSample(data, name)
        ? enabled
            .getValue()
            .then((on) => (on === true ? savePoints(data) : false))
        : undefined;
    if (!job) return;
    void job.then(
      (ok) => reply(ok),
      () => reply(false),
    );
    return true;
  });
});
