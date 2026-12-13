import { it, expect, vi, afterEach } from "vitest";
import { parseHTML } from "linkedom";
import { readFileSync } from "node:fs";
import {
  balanceObserver,
  exactBalance,
} from "../src/features/collector/balance";
import { collector } from "../src/features/collector/collector";
import {
  pointRecorder,
  isSample,
  type Points,
  type Sample,
} from "../src/lib/points";
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
function setup() {
  const { document, window } = parseHTML(
    '<html><body><aside class="community-points-summary"><span data-test-selector="balance-string">1,200</span></aside></body></html>',
  );
  vi.stubGlobal("location", { href: "https://www.twitch.tv/demo" });
  vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" }));
  vi.stubGlobal("MutationObserver", window.MutationObserver);
  window.HTMLElement.prototype.getClientRects = () =>
    [{}] as unknown as DOMRectList;
  const root = document.querySelector("aside")!;
  const node = document.querySelector("span")!;
  return { root, node, document };
}
it("rejects approximate, ambiguous, hidden or unrelated readings", () => {
  const { root, node } = setup();
  expect(exactBalance(root)).toBe(1200);
  for (const text of ["12K", "1.2M", "12.5", "+50", "-50", "2,34,567", ""]) {
    node.textContent = text;
    expect(exactBalance(root)).toBeUndefined();
  }
  node.textContent = "12 000";
  expect(exactBalance(root)).toBe(12000);
  node.hidden = true;
  expect(exactBalance(root)).toBeUndefined();
  node.hidden = false;
  root.append(node.cloneNode(true));
  expect(exactBalance(root)).toBeUndefined();
  root.innerHTML = "<button>500</button>";
  expect(exactBalance(root)).toBeUndefined();
});
it("observes passive changes without clicking, resets on navigation and cancels pending updates on pause", async () => {
  vi.useFakeTimers();
  const { document, node, root } = setup();
  const send = vi.fn(),
    click = vi.fn();
  const balance = balanceObserver(send);
  const app = collector(document, click, () => true, balance.inspect);
  app.enable(true);
  await vi.advanceTimersByTimeAsync(700);
  node.textContent = "1250";
  await vi.advanceTimersByTimeAsync(700);
  expect(send).toHaveBeenLastCalledWith({
    type: "balance",
    name: "demo",
    previous: 1200,
    value: 1250,
  });
  location.href = "https://www.twitch.tv/second";
  node.textContent = "8500";
  await vi.advanceTimersByTimeAsync(700);
  expect(send).toHaveBeenCalledTimes(2);
  root.replaceWith(root.cloneNode(true));
  await vi.advanceTimersByTimeAsync(700);
  expect(send).toHaveBeenLastCalledWith({
    type: "balance",
    name: "second",
    previous: null,
    value: 8500,
  });
  document.querySelector("span")!.textContent = "9000";
  await vi.advanceTimersByTimeAsync(100);
  app.enable(false);
  await vi.advanceTimersByTimeAsync(800);
  expect(send).toHaveBeenCalledTimes(3);
  expect(click).not.toHaveBeenCalled();
});
function sample(previous: number | null, value: number): Sample {
  return { type: "balance", name: "demo", value, previous };
}
it("rejects invalid and mismatched messages", () => {
  expect(isSample(sample(null, 0), "demo")).toBe(true);
  for (const data of [
    sample(null, -1),
    sample(0, 1.5),
    sample(NaN, 1),
    { ...sample(0, 1), url: "bad" },
  ])
    expect(isSample(data, "demo")).toBe(false);
  expect(isSample(sample(null, 5), "other")).toBe(false);
});
it("counts matching transitions once across tabs and shows time windows for passive-only channels", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 1, 1, 12));
  let rows: Points[] = [];
  const record = pointRecorder(
    async () => structuredClone(rows),
    async (value) => {
      rows = value;
    },
  );
  await record(sample(null, 100));
  await Promise.all([
    record(sample(100, 160)),
    record(sample(100, 160)),
    record(sample(100, 120)),
  ]);
  await record(sample(160, 110));
  await record(sample(null, 2000));
  vi.advanceTimersByTime(61 * 60000);
  await record(sample(2000, 2010));
  expect(rows[0]).toMatchObject({ balance: 2010, up: 70, down: 50 });
  const { document, window } = parseHTML(
    readFileSync("src/entrypoints/popup/index.html", "utf8"),
  );
  vi.stubGlobal("document", document);
  const { renderPoints } = await import("../src/entrypoints/popup/channels");
  renderPoints(rows);
  const cells = document.querySelectorAll("tbody td");
  expect(Array.from(cells, (c) => c.textContent)).toEqual([
    "0",
    "70",
    "50",
    (2010).toLocaleString(),
    "—",
  ]);
  const select = document.querySelector("select")!;
  select.querySelector<HTMLOptionElement>('[value="60"]')!.selected = true;
  select.dispatchEvent(new window.Event("change"));
  expect(document.querySelector("#movement")!.textContent).toContain("+10");
});
