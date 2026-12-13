export type Sample = {
  type: "balance";
  name: string;
  previous: number | null;
  value: number;
};
type Changes = { up: number; down: number };
export type Points = Changes & {
  name: string;
  balance: number;
  updated: number;
  days: Record<string, Changes>;
  minutes?: Record<string, Changes>;
};
function amount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 2147483647
  );
}
export function isSample(
  data: unknown,
  channel: string | undefined,
): data is Sample {
  if (!channel || !data || typeof data !== "object") return false;
  const s = data as Partial<Sample>;
  return (
    Object.keys(data).length === 4 &&
    s.type === "balance" &&
    s.name === channel &&
    amount(s.value) &&
    (s.previous === null || amount(s.previous))
  );
}
export function daysEnding(now: number) {
  const date = new Date(now);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() - i,
      12,
    );
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
  });
}
function changes(c: Changes) {
  return (
    c &&
    Number.isSafeInteger(c.up) &&
    c.up >= 0 &&
    Number.isSafeInteger(c.down) &&
    c.down >= 0
  );
}
export function validPoints(rows: unknown): Points[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter(
    (r) =>
      changes(r) &&
      typeof r.name === "string" &&
      /^[a-z0-9_]{1,25}$/.test(r.name) &&
      amount(r.balance) &&
      Number.isSafeInteger(r.updated) &&
      r.updated > 0 &&
      r.updated <= 8.64e15 &&
      r.days &&
      typeof r.days === "object" &&
      Object.values<Changes>(r.days).every(changes) &&
      (!r.minutes || Object.values<Changes>(r.minutes).every(changes)),
  );
}
export function pointRecorder(
  read: () => Promise<unknown>,
  write: (rows: Points[]) => Promise<void>,
) {
  let queue = Promise.resolve();
  return (s: Sample) => {
    let accepted = true;
    const op = queue.then(async () => {
      const rows = validPoints(await read());
      const row = rows.find((r) => r.name === s.name);
      const now = Date.now();
      if (!row) {
        rows.push({
          name: s.name,
          balance: s.value,
          updated: now,
          up: 0,
          down: 0,
          days: {},
        });
      } else {
        // A delayed second tab may report an already applied transition.
        if (row.balance === s.value) return;
        if (s.previous !== null && s.previous !== row.balance) {
          accepted = false;
          return;
        }
        const delta = s.previous === null ? 0 : s.value - s.previous;
        const dates = daysEnding(now);
        const days: Record<string, Changes> = {};
        for (const date of dates)
          if (row.days[date]) days[date] = row.days[date];
        const day = (days[dates[0]!] ??= { up: 0, down: 0 });
        const key = delta > 0 ? "up" : "down";
        day[key] += Math.abs(delta);
        row[key] += Math.abs(delta);
        const minute = Math.floor(now / 60000);
        const minutes: Record<string, Changes> = {};
        for (const [stamp, change] of Object.entries(row.minutes ?? {})) {
          if (+stamp > minute - 60 && +stamp <= minute) minutes[stamp] = change;
        }
        if (delta)
          (minutes[minute] ??= { up: 0, down: 0 })[key] += Math.abs(delta);
        row.minutes = minutes;
        Object.assign(row, { days, balance: s.value, updated: now });
      }
      await write(rows);
    });
    queue = op.catch(() => {});
    return op.then(() => accepted);
  };
}
