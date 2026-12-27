const $ = (id) => document.getElementById(id),
  icon = (n) =>
    '<svg aria-hidden="true" class="lucide lucide-' +
    n +
    '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><use href="assets/ui/icons.svg#' +
    n +
    '"></use></svg>',
  fmt = (n) => n.toLocaleString("en-US"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  sum = (a) => a.reduce((x, y) => x + y, 0),
  ids = [0, 1, 2, 3, 4, 5, 6, 7, 8];
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
function sprite(i) {
  return (
    '<span class="sprite ' +
    (i >= 6 ? "extra" : "") +
    '" style="--pos:' +
    (i % 3) * 50 +
    "% " +
    (i > 2 && i < 6 ? 100 : 0) +
    '%"></span>'
  );
}
const btn = (label, fn, gold = false) =>
  '<button class="btn ' + (gold ? "gold" : "") + '" onclick="' + fn + '">' + label + "</button>";
function toast(t) {
  clearTimeout(timer);
  $("toast").textContent = t;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), 2300);
}
