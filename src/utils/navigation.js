/** Scroll the element with this id into view, if it is on the page. */
export function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
