import type { Channel } from "../../lib/channels";

const search = document.querySelector<HTMLInputElement>('[type="search"]')!;
const body = document.querySelector("tbody")!;
const notice = document.querySelector<HTMLElement>("#notice")!;
const tools = document.querySelector<HTMLElement>("#tools")!;
const scroll = document.querySelector<HTMLElement>(".scroll")!;
const buttons =
  document.querySelectorAll<HTMLButtonElement>("button[data-key]");
let key: keyof Channel = "attempts";
let direction = -1;
let rows: Channel[] = [];
let missing = 0;

function draw() {
  const query = search.value?.trim().toLowerCase() ?? "";
  const visible = rows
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
        : !rows.length
          ? "Channels appear after the first automatic bonus click."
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
      bar.style.width = (100 * row.attempts) / peak + "%";
      count.append(bar);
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
      date.append(time);
      tr.append(name, count, date);
      return tr;
    }),
  );
}
search.oninput = draw;
for (const button of buttons)
  button.onclick = () => {
    const next = button.dataset.key as keyof Channel;
    direction = next === key ? -direction : next === "name" ? 1 : -1;
    key = next;
    draw();
  };
export function renderChannels(channels: Channel[], total: number) {
  rows = channels;
  missing = total - rows.reduce((sum, row) => sum + row.attempts, 0);
  document.querySelector("#count")!.textContent = String(rows.length);
  tools.hidden = rows.length < 5;
  draw();
}
