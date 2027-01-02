/** Smoothly scrolls to the top of the page without leaving `#top` in the browser URL bar. */
export function scrollToPageTop() {
  if (typeof window === "undefined") return;
  if (window.location.hash === "#top") {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}
