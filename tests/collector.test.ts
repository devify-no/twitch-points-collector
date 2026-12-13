import { observe } from "../src/lib/state";
import { readFileSync } from "node:fs";
import { parseHTML } from "linkedom";
import { it, expect, vi, afterEach } from "vitest";
import { collector } from "../src/features/collector/collector";
import {
  empty,
  enabledByDefault,
  normalize,
  message,
  recorder,
} from "../src/lib/state";
const html = readFileSync("tests/fixtures/channel.html", "utf8");
afterEach(() => vi.unstubAllGlobals());
function setup() {
  const { document: doc, window } = parseHTML(html);
  vi.stubGlobal("MutationObserver", window.MutationObserver);
  vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" }));
  Object.assign(window.HTMLElement.prototype, {
    getClientRects: () => [{}],
    scrollIntoView: () => {},
  });
  const attempt = vi.fn();
  const app = collector(doc, attempt);
  const button = doc.querySelector<HTMLButtonElement>("#free")!;
  const clicks = vi.fn();
  doc.addEventListener("click", (event) => clicks(event.target));
  return { doc, button, app, attempt, clicks };
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
it("starts enabled with no attempts", () => {
  expect(enabledByDefault).toBe(true);
  expect(normalize(undefined)).toEqual(empty);
});
it("auto-clicks only the bonus on startup, once across changes and pause", async () => {
  const { app, button, clicks, attempt } = setup();
  app.enable(true);
  button.append("a", "b");
  button.setAttribute("aria-label", "Hent bonus");
  await flush();
  app.enable(false);
  app.enable(true);
  expect(clicks.mock.calls).toEqual([[button]]);
  expect(attempt).toHaveBeenCalledTimes(1);
});
it("ignores unrelated rewards and waits for a new bonus", async () => {
  const { app, button, clicks } = setup();
  const icon = button.firstElementChild!;
  icon.remove();
  app.enable(true);
  expect(clicks).not.toHaveBeenCalled();
  button.append(icon);
  await flush();
  expect(clicks.mock.calls).toEqual([[button]]);
});
it.each([
  "hidden",
  "disabled",
  "aria-disabled",
  "inert",
  "aria-hidden",
  "aria-haspopup",
  "formaction",
])("rejects %s", (attr) => {
  const { app, button, clicks } = setup();
  button.setAttribute(attr, "true");
  app.enable(true);
  expect(clicks).not.toHaveBeenCalled();
});
it("rejects ambiguous summaries and disconnects on pause", async () => {
  const { app, doc, clicks } = setup();
  const copy = doc.querySelector("aside")!.cloneNode(true) as Element;
  doc.body.append(copy);
  app.enable(true);
  expect(clicks).not.toHaveBeenCalled();
  app.enable(false);
  copy.remove();
  await flush();
  expect(clicks).not.toHaveBeenCalled();
  app.enable(true);
  expect(clicks).toHaveBeenCalledTimes(1);
});
it("suppresses immediate remounts and handles subsequent channels", async () => {
  const { app, doc, clicks } = setup();
  const clock = vi.spyOn(performance, "now").mockReturnValue(0);
  const chat = doc.querySelector("aside")!;
  app.enable(true);
  const copy = chat.cloneNode(true) as Element;
  chat.replaceWith(copy);
  await flush();
  expect(clicks).toHaveBeenCalledTimes(1);
  clock.mockReturnValue(6000);
  copy.replaceWith(chat.cloneNode(true));
  await flush();
  clock.mockRestore();
  expect(clicks).toHaveBeenCalledTimes(2);
});
it("does nothing after extension invalidation", () => {
  const { doc, clicks } = setup();
  collector(doc, vi.fn(), () => false).enable(true);
  expect(clicks).not.toHaveBeenCalled();
});
it("rejects invalid messages", () => {
  for (const data of [
    null,
    [],
    0,
    "attempt",
    { type: "other" },
    { type: "attempt" },
    { type: "attempt", id: "bad" },
    { type: "attempt", url: "x" },
  ])
    expect(message(data)).toBe(false);
  expect(message({ type: "attempt", id: crypto.randomUUID() })).toBe(true);
});
it("retains older counts, ignores corrupt timestamps and counts", () => {
  expect(normalize({ attempts: 7 })).toEqual({ attempts: 7, latest: null });
  expect(normalize({ attempts: -1 })).toEqual(empty);
  expect(normalize({ attempts: 1, latest: "x" }).latest).toBeNull();
});
it("serializes multiple tabs and reads durable totals after restart", async () => {
  let value = empty;
  const start = () =>
    recorder(
      async () => value,
      async (s) => {
        value = s;
      },
    );
  const record = start();
  await Promise.all(
    Array.from({ length: 100 }, () => record(crypto.randomUUID())),
  );
  const id = crypto.randomUUID();
  await start()(id);
  await start()(id);
  expect(value.recent).toHaveLength(32);
  expect(value.attempts).toBe(101);
  expect(value.latest).toBeGreaterThan(0);
});
it("applies live settings ahead of stale startup reads and unsubscribes", async () => {
  const { app, clicks, button } = setup();
  const listeners = new Set<(on: boolean) => void>();
  const stop = observe<boolean>(
    {
      watch(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      getValue: async () => true,
    },
    app.enable,
    () => {
      throw Error();
    },
  );
  listeners.forEach((fn) => fn(false));
  await flush();
  expect(clicks).not.toHaveBeenCalled();
  listeners.forEach((fn) => fn(true));
  expect(clicks).toHaveBeenCalledWith(button);
  stop();
  expect(listeners.size).toBe(0);
});
it("recovers after a failed storage write", async () => {
  const write = vi
    .fn()
    .mockRejectedValueOnce(Error("write failed"))
    .mockResolvedValue(undefined);
  const record = recorder(async () => empty, write);
  await expect(record(crypto.randomUUID())).rejects.toThrow("write failed");
  await record(crypto.randomUUID());
  expect(write).toHaveBeenLastCalledWith({
    version: 2,
    channels: [],
    attempts: 1,
    latest: expect.any(Number),
    recent: [expect.any(String)],
  });
});
