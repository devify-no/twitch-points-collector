// Provisional Twitch structure. Never match by label or by button colour.
export const summary = ".community-points-summary";
export const bonus = ".claimable-bonus__icon";
export function candidate(root: Element) {
  const icons = root.querySelectorAll(bonus);
  const button = icons.length === 1 ? icons[0]?.closest("button") : null;
  if (
    !button ||
    !button.isConnected ||
    button.matches(
      '[form],[formaction],[type="submit"],[type="reset"],[aria-haspopup]',
    ) ||
    button.closest('form,a[href],[role="dialog"]') ||
    button.querySelector('button,a[href],[role="button"]') ||
    button.closest(summary) !== root ||
    button.matches(":disabled") ||
    button.closest(
      '[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"],[disabled]',
    ) ||
    !button.getClientRects().length
  )
    return null;
  const style = getComputedStyle(button);
  if (
    style.visibility !== "visible" ||
    style.pointerEvents === "none" ||
    style.opacity === "0" ||
    button.checkVisibility?.({
      opacityProperty: true,
      visibilityProperty: true,
    }) === false
  )
    return null;
  return button;
}
