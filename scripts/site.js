/* global el, jd, background, createReview, activeItems, reviewSummary */
function focusEditor() {
  jd.focus({ preventScroll: true });
  el("desk").scrollIntoView({ block: "start" });
}
el("write").onclick = el("story-start").onclick = focusEditor;
const initialHint = el("count").textContent;
function recount() {
  const n = createReview(jd.value).length;
  el("jd-size").textContent = jd.value.length.toLocaleString("en-US") + " / 15,000";
  el("bio-size").textContent = background.value.length.toLocaleString("en-US") + " / 10,000";
  el("count").textContent = n ? "拆分去重后共 " + n + " 条。多个条件写在同一句时，可先手动换行。" : initialHint;
}
jd.addEventListener("input", recount);
background.addEventListener("input", recount);
for (const id of ["edit", "own", "cancel", "restore"]) el(id).addEventListener("click", recount);
el("download").addEventListener("click", () => {
  if (reviewSummary(activeItems()).included) {
    el("after").hidden = false;
    el("after").scrollIntoView({ block: "nearest" });
  }
});
for (const id of ["edit", "own"]) el(id).addEventListener("click", () => {
  el("after").hidden = true;
});
el("copy").onclick = async () => {
  const url = document.querySelector('link[rel="canonical"]').href;
  try {
    await navigator.clipboard.writeText(url);
    el("copied").textContent = "已复制体验站链接，不包含你的输入。";
  } catch {
    el("copied").textContent = "请手动复制体验链接 " + url;
  }
};
