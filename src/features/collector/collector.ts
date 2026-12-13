import { summary, candidate } from "./selectors";

export function collector(
  doc: Document,
  attempt: () => void,
  valid = () => true,
  balance?: (root?: Element) => void,
) {
  const seen = new WeakSet<HTMLButtonElement>();
  let active = false;
  let lastAttempt = -Infinity;
  const roots = new Set<Element>();
  function inspect() {
    if (!active || !valid()) return;
    if (roots.size !== 1) {
      balance?.();
      return;
    }
    const [root] = roots;
    if (!root?.matches(summary)) return;
    balance?.(root);
    const button = candidate(root);
    if (!button || seen.has(button)) return;
    // Mark before dispatch. Twitch can synchronously replace a clicked button.
    seen.add(button);
    const now = performance.now();
    if (now - lastAttempt < 5000) return;
    lastAttempt = now;
    button.click();
    attempt();
  }
  const detail = new MutationObserver(inspect);
  function discover(records?: MutationRecord[]) {
    let changed = false;
    for (const root of roots)
      if (!root.isConnected || !root.matches(summary)) {
        roots.delete(root);
        changed = true;
      }
    function add(el: Element) {
      if (el.isConnected && !roots.has(el)) {
        roots.add(el);
        changed = true;
      }
    }
    if (!records) doc.querySelectorAll(summary).forEach(add);
    else
      for (const record of records)
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1) continue;
          const el = node as Element;
          if (el.matches(summary)) add(el);
          if (el.childElementCount) el.querySelectorAll(summary).forEach(add);
        }
    if (!changed) return;
    detail.disconnect();
    for (const root of roots)
      detail.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          "class",
          "style",
          "hidden",
          "disabled",
          "aria-disabled",
          "aria-hidden",
          "inert",
        ],
      });
    inspect();
  }
  const discovery = new MutationObserver(discover);
  function enable(on: boolean) {
    if (active === on) return;
    active = on;
    if (on) {
      discovery.observe(doc, { childList: true, subtree: true });
      discover();
    } else {
      discovery.disconnect();
      detail.disconnect();
      roots.clear();
      balance?.();
    }
  }
  return { enable };
}
