import css from "./styles.css?inline";

/** Adds the stylesheet once. Skipped when `react-confirm-popup/styles.css` is already on the page. */
export function injectStyles() {
  if (getComputedStyle(document.documentElement).getPropertyValue("--rcp")) return;
  const style = document.createElement("style");
  style.textContent = css;
  // First in <head>, so the app's own CSS wins.
  document.head.prepend(style);
}
