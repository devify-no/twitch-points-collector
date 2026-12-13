import { channelFromUrl } from "../../lib/channels";
import type { Sample } from "../../lib/points";

export function exactBalance(root: Element) {
  const nodes = root.querySelectorAll(
    '[data-test-selector="balance-string"],[data-a-target="balance-string"]',
  );
  const node = nodes[0];
  if (
    nodes.length !== 1 ||
    !node ||
    node.closest('[hidden],[inert],[aria-hidden="true"]') ||
    !node.getClientRects().length ||
    getComputedStyle(node).visibility !== "visible" ||
    node.checkVisibility?.({
      opacityProperty: true,
      visibilityProperty: true,
    }) === false
  )
    return;
  const text = node.textContent?.trim() ?? "";
  if (!/^(?:\d+|\d{1,3}([., \u00a0\u202f])\d{3}(?:\1\d{3})*)$/.test(text))
    return;
  const value = Number(text.replace(/\D/g, ""));
  return Number.isSafeInteger(value) && value <= 2147483647 ? value : undefined;
}

// Only compare settled readings from one continuous channel view.
export function balanceObserver(
  send: (sample: Sample) => Promise<boolean> | void,
) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  let previous: number | null = null;
  let channel: string | undefined;
  let lastRoot: Element | undefined;
  let blocked: Element | undefined;
  function reset() {
    clearTimeout(pending);
    previous = null;
    channel = undefined;
    lastRoot = undefined;
    blocked = undefined;
  }
  function inspect(root?: Element) {
    clearTimeout(pending);
    if (!root) {
      reset();
      return;
    }
    const name = globalThis.location && channelFromUrl(location.href);
    if (channel !== name) {
      previous = null;
      if (lastRoot === root) blocked = root;
      channel = name;
    }
    if (lastRoot !== root) previous = null;
    lastRoot = root;
    if (!name || blocked === root) return;
    const value = exactBalance(root);
    if (value === undefined) {
      previous = null;
      return;
    }
    if (value === previous) return;
    pending = setTimeout(() => {
      if (
        !root.isConnected ||
        channelFromUrl(location.href) !== name ||
        exactBalance(root) !== value
      )
        return;
      const delivery = send({ type: "balance", name, previous, value });
      previous = value;
      // A missed write breaks continuity. Rebaseline on the next reading.
      void delivery?.then((ok) => {
        if (!ok && channel === name && previous === value && lastRoot === root)
          previous = null;
      });
    }, 600);
  }
  return { inspect, reset };
}
