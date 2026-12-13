export type Channel = { name: string; attempts: number; latest: number };

const reserved = new Set(
  "directory downloads drops settings subscriptions inventory wallet videos search friends messages login signup turbo jobs store moderator dashboard popout embed teams team collections clips browse following prime creatorcamp payments products".split(
    " ",
  ),
);

export function channelFromUrl(url: string) {
  const { origin, pathname } = new URL(url);
  if (origin !== "https://www.twitch.tv") return;
  const name = /^\/(?:moderator\/)?([a-z0-9_]{1,25})\/?$/i
    .exec(pathname)?.[1]
    ?.toLowerCase();
  return name && !reserved.has(name) ? name : undefined;
}

export function readChannels(rows: unknown, total: number): Channel[] {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  return rows
    .filter((row): row is Channel => {
      if (
        !row ||
        typeof row.name !== "string" ||
        !/^[a-z0-9_]{1,25}$/.test(row.name) ||
        seen.has(row.name) ||
        !Number.isSafeInteger(row.attempts) ||
        row.attempts < 1 ||
        row.attempts > total ||
        !Number.isSafeInteger(row.latest) ||
        row.latest < 1 ||
        row.latest > 8.64e15
      )
        return false;
      seen.add(row.name);
      total -= row.attempts;
      return true;
    })
    .map(({ name, attempts, latest }) => ({ name, attempts, latest }));
}
