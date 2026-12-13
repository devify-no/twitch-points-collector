import { readFileSync } from "node:fs";
import { parseHTML } from "linkedom";
import { it, expect, vi, afterEach } from "vitest";

// WXT caches the browser reference across imports. Replace its APIs per test.
const browserMock = {};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(["normal", "lost reply", "failed write", "unavailable worker"])(
  "counts a fixture click once through background, WXT storage and popup (%s)",
  async (mode) => {
    let deliveries = 0;
    const data: Record<string, unknown> = {};
    const watchers = new Set<(changes: object) => void>();
    const local = {
      get: async () => structuredClone(data),
      set: async (values: Record<string, unknown>) => {
        if (mode === "failed write" && deliveries === 1 && "stats" in values)
          throw Error("write failed");
        const changes = Object.fromEntries(
          Object.entries(values).map(([key, newValue]) => [
            key,
            { newValue, oldValue: data[key] },
          ]),
        );
        Object.assign(data, structuredClone(values));
        watchers.forEach((fn) => fn(changes));
      },
      onChanged: {
        addListener: (fn: (changes: object) => void) => watchers.add(fn),
      },
    };
    type Handler = (
      value: unknown,
      sender: object,
      reply: (ok: boolean) => void,
    ) => boolean;
    let handle: Handler;
    const sender = {
      id: "test",
      tab: { id: 3 },
      frameId: 0,
      url:
        mode === "lost reply"
          ? "https://www.twitch.tv/moderator/Fixture"
          : "https://www.twitch.tv/fixture",
    };
    const runtime = {
      id: "test",
      getManifest: () => ({ version: "0.1.0" }),
      onMessage: {
        addListener: (fn: Handler) => {
          handle = fn;
        },
      },
      sendMessage: (value: unknown) =>
        new Promise((resolve, reject) => {
          deliveries++;
          if (deliveries === 1 && mode === "unavailable worker")
            return reject(Error("unavailable"));
          if (
            !handle(value, sender, (ok) =>
              deliveries === 1 && mode === "lost reply"
                ? reject(Error("lost"))
                : resolve(ok),
            )
          )
            resolve(undefined);
        }),
    };
    const extension = Object.assign(browserMock, {
      runtime,
      storage: { local },
    });
    vi.stubGlobal("browser", extension);
    vi.stubGlobal("chrome", extension);
    vi.stubGlobal("defineBackground", (main: () => void) => main());
    const popup = () =>
      parseHTML(readFileSync("src/entrypoints/popup/index.html", "utf8"))
        .document;
    const ui = popup();
    vi.stubGlobal("document", ui);
    await import("../src/entrypoints/background");
    await import("../src/entrypoints/popup/main");
    await vi.waitFor(() =>
      expect(ui.querySelector("#total")?.textContent).toBe("0"),
    );
    const { window, document } = parseHTML(
      readFileSync("tests/fixtures/channel.html", "utf8"),
    );
    vi.stubGlobal("document", document);
    vi.stubGlobal("MutationObserver", window.MutationObserver);
    vi.stubGlobal("getComputedStyle", () => ({ visibility: "visible" }));
    window.HTMLElement.prototype.getClientRects = () =>
      [{}] as unknown as DOMRectList;
    const click = vi.spyOn(
      document.querySelector<HTMLButtonElement>("#free")!,
      "click",
    );
    vi.stubGlobal(
      "defineContentScript",
      (config: { main: (ctx: object) => void }) => config,
    );
    const content = await import("../src/entrypoints/twitch.content");
    const main = content.default.main as (ctx: unknown) => void;
    main({ isValid: true, onInvalidated: vi.fn(), setTimeout });
    vi.stubGlobal("document", ui);
    await vi.waitFor(() => expect(deliveries).toBe(mode === "normal" ? 1 : 2));
    await vi.waitFor(() => expect(click).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(data.stats).toMatchObject({ attempts: 1 }));
    await vi.waitFor(() =>
      expect(ui.querySelector("#total")?.textContent).toBe("1"),
    );
    expect(ui.querySelector("#latest")?.textContent).not.toBe("Never");
    expect(ui.querySelector("tbody th")?.textContent).toBe("fixture");
    expect(ui.querySelector("tbody td")?.textContent).toBe("1");
    const reopened = popup();
    vi.stubGlobal("document", reopened);
    vi.resetModules();
    await import("../src/entrypoints/popup/main");
    await vi.waitFor(() =>
      expect(reopened.querySelector("#total")?.textContent).toBe("1"),
    );
  },
);
