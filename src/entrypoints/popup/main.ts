import "./style.css";
import { enabled, stats } from "../../lib/storage";
import { normalize, observe } from "../../lib/state";
const toggle = document.querySelector("input")!;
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
observe(enabled, render, unavailable);
observe(
  stats,
  (value) => {
    const { attempts, latest } = normalize(value);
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
