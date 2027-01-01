const $ = (id) => document.getElementById(id),
  icon = (n) =>
    '<svg aria-hidden="true" class="lucide lucide-' +
    n +
    '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><use href="assets/ui/icons.svg#' +
    n +
    '"></use></svg>',
  fmt = (n) => n.toLocaleString("en-US"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  sum = (a) => a.reduce((x, y) => x + y, 0);
document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
// Collection art follows the saved hero. Individual receipts can override it.
function isAway(id) {
  return (s.friends?.[id]?.away || 0) > 0;
}
function awayLock(id) {
  return isAway(id) ? 'disabled data-away="true"' : "";
}
function heroFinish(i, rank = s.finishes?.[i]) {
  if (!rank) return "";
  const name = finishes[rank]?.name;
  if (!name) return "";
  return ` data-finish="${rank}" title="${name}"${s.motion ? " data-shimmer" : ""}`;
}
function portraitLabel(i, rank = s.finishes?.[i]) {
  const name = rank && finishes[rank]?.name;
  return heroes[i].name + (name ? ", " + name + " finish" : "");
}
function finishSeal(rank) {
  const glyph = rank && finishes[rank]?.glyph;
  return glyph ? `<span class="finishSeal" aria-hidden="true">${icon(glyph)}</span>` : "";
}
function sprite(i) {
  return (
    '<span class="sprite ' +
    (i >= 9 ? "recruit" + i : i >= 6 ? "extra" : "") +
    '"' + heroFinish(i) + ' style="--pos:' +
    (i % 3) * 50 +
    "% " +
    (i > 2 && i < 6 ? 100 : 0) +
    '%" role="img" aria-label="' + portraitLabel(i) + '">' + finishSeal(s.finishes?.[i]) + "</span>"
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
