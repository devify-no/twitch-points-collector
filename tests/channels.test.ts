import { it, expect, vi } from "vitest";
import { channelFromUrl } from "../src/lib/channels";
import { normalize, recorder } from "../src/lib/state";
import { parseHTML } from "linkedom";
import { readFileSync } from "node:fs";

it("keeps just the channel slug on live routes", () => {
  expect(channelFromUrl("https://www.twitch.tv/Mixed_1/?ref=x#abc")).toBe(
    "mixed_1",
  );
  expect(
    channelFromUrl("https://www.twitch.tv/moderator/Mixed_1/?ref=x#abc"),
  ).toBe("mixed_1");
  for (const path of [
    "moderator",
    "moderator/",
    "moderator//name",
    "moderator/name/chat",
    "moderator/settings",
    "moderator/a%2Fb",
    "",
    "directory",
    "videos/123",
    "settings",
    "name/clips",
    "a%20b",
    "a-b",
  ])
    expect(channelFromUrl("https://www.twitch.tv/" + path)).toBeUndefined();
  expect(channelFromUrl("https://example.com/name")).toBeUndefined();
});
it("migrates totals and receipts and serializes channel updates", async () => {
  const id = crypto.randomUUID();
  let value: unknown = { attempts: 7, recent: [id] };
  const record = recorder(
    async () => value,
    async (s) => {
      value = s;
    },
  );
  await Promise.all([
    record(id, "a"),
    record(crypto.randomUUID(), "b"),
    record(crypto.randomUUID(), "a"),
    record(crypto.randomUUID(), "b"),
    record(crypto.randomUUID()),
  ]);
  expect(normalize(value)).toMatchObject({
    version: 2,
    attempts: 11,
    channels: [
      { name: "b", attempts: 2 },
      { name: "a", attempts: 1 },
    ],
  });
});
it("filters malformed and duplicate rows", () => {
  const row = { name: "valid", attempts: 2, latest: 1 };
  expect(
    normalize({
      version: 2,
      attempts: 6,
      channels: [
        null,
        row,
        row,
        { ...row, name: "<bad>" },
        { ...row, name: "other", attempts: -1 },
      ],
    }).channels,
  ).toEqual([row]);
});
it("sorts and filters local attempts while preserving the original total", async () => {
  const { document } = parseHTML(
    readFileSync("src/entrypoints/popup/index.html", "utf8"),
  );
  vi.stubGlobal("document", document);
  try {
    const { renderChannels } =
      await import("../src/entrypoints/popup/channels");
    renderChannels(
      ["echo", "beta", "charlie", "alpha", "delta"].map((name, i) => ({
        name,
        attempts: i + 1,
        latest: 10 - i,
      })),
      16,
    );
    const first = () => document.querySelector("tbody th")?.textContent;
    expect(first()).toBe("delta");
    document.querySelector<HTMLButtonElement>('[data-key="latest"]')!.click();
    expect(first()).toBe("echo");
    const search = document.querySelector<HTMLInputElement>('[type="search"]')!;
    search.value = "BET";
    search.dispatchEvent(new document.defaultView!.Event("input"));
    expect(first()).toBe("beta");
    expect(document.querySelector("#notice")?.textContent).toContain(
      "1 attempt without",
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
