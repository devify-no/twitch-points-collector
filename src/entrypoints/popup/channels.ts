import { daysEnding, validPoints, type Points } from "../../lib/points";
import type { Channel } from "../../lib/channels";

const search = document.querySelector<HTMLInputElement>('[type="search"]')!;
const body = document.querySelector("tbody")!;
const notice = document.querySelector<HTMLElement>("#notice")!;
const tools = document.querySelector<HTMLElement>("#tools")!;
const scroll = document.querySelector<HTMLElement>(".scroll")!;
const buttons =
  document.querySelectorAll<HTMLButtonElement>("button[data-key]");
const period = document.querySelector<HTMLSelectElement>("#period")!;
type Row = Channel & {
  up: number;
  down: number;
  balance: number;
  updated: number;
  history: number[];
};
let balances: Points[] = [];
let key: keyof Omit<Row, "history"> = "attempts";
let direction = -1;
let rows: Channel[] = [];
let missing = 0;

function draw() {
  const query = search.value?.trim().toLowerCase() ?? "";
  const now = Date.now();
  const dates = daysEnding(now);
  const range = Number(period.value) || 0;
  const combined = new Map<string, Row>();
  for (const row of rows)
    combined.set(row.name, {
      ...row,
      up: -1,
      down: -1,
      balance: -1,
      updated: 0,
      history: [],
    });
  let up = 0,
    down = 0;
  for (const p of balances) {
    const row = combined.get(p.name) ?? {
      name: p.name,
      attempts: 0,
      latest: 0,
    };
    const sum = (key: "up" | "down") =>
      range === 60
        ? Object.entries(p.minutes ?? {}).reduce(
            (sum, [stamp, c]) =>
              +stamp > Math.floor(now / 60000) - 60 &&
              +stamp <= Math.floor(now / 60000)
                ? sum + c[key]
                : sum,
            0,
          )
        : range
          ? dates
              .slice(0, range)
              .reduce((n, d) => n + (p.days[d]?.[key] ?? 0), 0)
          : p[key];
    const increase = sum("up"),
      decrease = sum("down");
    up += increase;
    down += decrease;
    combined.set(p.name, {
      ...row,
      up: increase,
      down: decrease,
      balance: p.balance,
      updated: p.updated,
      history: dates.map((d) => p.days[d]?.up ?? 0).reverse(),
    });
  }
  document.querySelector("#count")!.textContent = String(combined.size);
  tools.hidden = combined.size < 5;
  document.querySelector<HTMLElement>("#explain")!.hidden = !balances.length;
  document.querySelector("#movement")!.textContent = balances.length
    ? "Observed   +" +
      up.toLocaleString() +
      "  /  −" +
      down.toLocaleString() +
      " points"
    : "Waiting for an exact Twitch balance";
  const visible = [...combined.values()]
    .filter((row) => row.name.includes(query))
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name);
      return direction * (key === "name" ? byName : a[key] - b[key]) || byName;
    });
  for (const button of buttons) {
    const header = button.parentElement!;
    if (button.dataset.key === key)
      header.setAttribute(
        "aria-sort",
        direction === 1 ? "ascending" : "descending",
      );
    else header.removeAttribute("aria-sort");
  }
  scroll.hidden = !visible.length;
  notice.textContent =
    query && !visible.length
      ? "No matching channels."
      : missing
        ? missing.toLocaleString() +
          (missing === 1 ? " attempt" : " attempts") +
          " without channel information."
        : !combined.size
          ? "Channels appear after an exact balance or bonus click."
          : "";
  notice.hidden = !notice.textContent;
  const peak = visible.reduce((max, row) => Math.max(max, row.attempts), 1);
  body.replaceChildren(
    ...visible.map((row) => {
      const tr = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = name.title = row.name;
      const count = document.createElement("td");
      count.textContent = row.attempts.toLocaleString();
      const bar = document.createElement("span");
      bar.style.width = (100 * row.attempts) / (peak || 1) + "%";
      count.append(bar);
      const cells = [row.up, row.down, row.balance].map((n) => {
        const cell = document.createElement("td");
        cell.textContent = n < 0 ? "—" : n.toLocaleString();
        return cell;
      });
      if (row.updated) {
        cells[2]!.title =
          "Last observed " + new Date(row.updated).toLocaleString();
        const chart = document.createElement("div");
        chart.className = "history";
        const peak = Math.max(1, ...row.history);
        chart.title =
          "Increases over the last 7 days, oldest first: " +
          row.history.join(", ");
        chart.setAttribute("role", "img");
        chart.setAttribute("aria-label", chart.title);
        for (const n of row.history) {
          const bar = document.createElement("i");
          bar.style.height = Math.max(8, (100 * n) / peak) + "%";
          chart.append(bar);
        }
        name.append(chart);
      }
      const date = document.createElement("td");
      const time = document.createElement("time");
      const when = new Date(row.latest);
      time.dateTime = when.toISOString();
      time.title = when.toLocaleString();
      time.textContent =
        when.toDateString() === new Date().toDateString()
          ? when.toLocaleTimeString(undefined, {
              hour: "numeric",
              minute: "2-digit",
            })
          : when.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              ...(when.getFullYear() !== new Date().getFullYear()
                ? { year: "numeric" }
                : {}),
            });
      if (row.latest) date.append(time);
      else date.textContent = "—";
      tr.append(name, count, ...cells, date);
      return tr;
    }),
  );
}
period.onchange = draw;
export function renderPoints(value: unknown) {
  balances = validPoints(value);
  draw();
}
search.oninput = draw;
for (const button of buttons)
  button.onclick = () => {
    const next = button.dataset.key as typeof key;
    direction = next === key ? -direction : next === "name" ? 1 : -1;
    key = next;
    draw();
  };
export function renderChannels(channels: Channel[], total: number) {
  rows = channels;
  missing = total - rows.reduce((sum, row) => sum + row.attempts, 0);

  draw();
}
