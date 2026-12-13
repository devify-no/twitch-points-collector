import "./style.css";
import { renderChannels, renderPoints } from "./channels";
import { enabled, stats, points } from "../../lib/storage";
import { normalize, observe } from "../../lib/state";
const toggle = document.querySelector<HTMLInputElement>("#enabled")!;
const status = document.querySelector("#status")!;
document.querySelector("#version")!.textContent =
  browser.runtime.getManifest().version;
function render(on: boolean) {
  toggle.disabled = false;
  toggle.checked = on === true;
  status.textContent = toggle.checked ? "Enabled" : "Paused";
}
function unavailable() {
  status.textContent = "Settings unavailable. Reopen the popup.";
}
observe(points, renderPoints, () => {
  document.querySelector("#movement")!.textContent = "Balance data unavailable";
});
observe(enabled, render, unavailable);
observe(
  stats,
  (value) => {
    const { attempts, latest, channels } = normalize(value);
    renderChannels(channels ?? [], attempts);
    document.querySelector("#total")!.textContent = attempts.toLocaleString();
    document.querySelector("#latest")!.textContent = latest
      ? new Date(latest).toLocaleString(undefined, {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "Never";
  },
  () => {
    document.querySelector("#latest")!.textContent = "Unavailable";
    document.querySelector("#notice")!.textContent =
      "Channel statistics unavailable.";
  },
);
toggle.onchange = async () => {
  toggle.disabled = true;
  try {
    await enabled.setValue(toggle.checked);
    render(await enabled.getValue());
  } catch {
    toggle.checked = !toggle.checked;
    unavailable();
  }
};
