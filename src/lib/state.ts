import { readChannels, type Channel } from "./channels";
export type Stats = {
  version?: 2;
  channels?: Channel[];
  attempts: number;
  latest: number | null;
  recent?: string[];
};
export const empty: Stats = { attempts: 0, latest: null };
export const enabledByDefault = true;
export function normalize(value: unknown): Stats {
  if (!value || typeof value !== "object") return empty;
  const { attempts, latest, recent, version, channels } =
    value as Partial<Stats>;
  if (
    typeof attempts !== "number" ||
    !Number.isSafeInteger(attempts) ||
    attempts <= 0
  )
    return empty;
  return {
    attempts,
    ...(version === 2
      ? { version, channels: readChannels(channels, attempts) }
      : {}),
    ...(Array.isArray(recent)
      ? { recent: recent.filter(validId).slice(-32) }
      : {}),
    latest:
      typeof latest === "number" &&
      Number.isSafeInteger(latest) &&
      latest > 0 &&
      latest <= 8.64e15
        ? latest
        : null,
  };
}
export function recorder(
  read: () => Promise<unknown>,
  write: (s: Stats) => Promise<void>,
) {
  let queue = Promise.resolve();
  return (id: string, name?: string) => {
    const operation = queue.then(async () => {
      const stored = await read();
      if (
        stored &&
        typeof stored === "object" &&
        "version" in stored &&
        stored.version !== 2 &&
        stored.version !== 1
      )
        throw Error("Unsupported stats version");
      const current = normalize(stored);
      const recent = current.recent ?? [];
      if (recent.includes(id)) return;
      // Commit the receipt and count together so a lost reply is safe to retry.
      // Legacy totals have no channel attribution. Start the breakdown on the first new click.
      const channels = current.channels ?? [];
      const latest = Date.now();
      if (name) {
        const row = channels.find((entry) => entry.name === name);
        if (row) {
          row.attempts++;
          row.latest = latest;
        } else channels.push({ name, attempts: 1, latest });
      }
      await write({
        version: 2,
        channels,
        attempts: current.attempts + 1,
        latest,
        recent: [...recent.slice(-31), id],
      });
    });
    queue = operation.catch(() => {});
    return operation;
  };
}
function validId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      id,
    )
  );
}
export function message(
  value: unknown,
): value is { type: "attempt"; id: string } {
  return (
    !!value &&
    typeof value === "object" &&
    Object.keys(value).length === 2 &&
    "id" in value &&
    validId(value.id) &&
    "type" in value &&
    value.type === "attempt"
  );
}

// Subscribe before reading so a slow initial read cannot undo a newer change.
export function observe<T>(
  item: {
    watch: (fn: (v: T) => void) => () => void;
    getValue: () => Promise<T>;
  },
  update: (v: T) => void,
  error: () => void,
) {
  let pending = true;
  const stop = item.watch((v) => {
    pending = false;
    update(v);
  });
  void item
    .getValue()
    .then((v) => {
      if (pending) update(v);
    })
    .catch(() => {
      if (pending) error();
    });
  return () => {
    pending = false;
    stop();
  };
}
