/* global availabilityExamples, createReview, planReview, reviewSummary, reviewText, categories, states */
const el = id => document.getElementById(id);
const jd = el("jd"), background = el("background"), size = 5;
let items = [], page = 0, dirty = false, snapshot = "";
let pending = null;
const samples = availabilityExamples.map(({ status, note }) => [
  { text:"每周至少到岗 3 天", category:"硬门槛", status, note },
  { text:"有产品实习经历优先", category:"加分项", status:"未满足",
    note:"我没有正式产品实习经历。这里写的是“优先”，不用因此放弃投递。" },
  { text:"参与用户需求分析，整理用户反馈", category:"核心能力", status:"满足",
    note:"在社区调研中访谈居民，将反馈整理成需求清单，并与团队一起汇报调研结果。" },
]);
let demo = false, selected = 1;
const activeItems = () => demo ? samples[selected] : items;

const choices = availabilityExamples.map(({ choice }, index) => {
  const button = add(el("choices"), "button", choice);
  button.onclick = () => chooseDays(index);
  return button;
});
function chooseDays(index) {
  selected = index;
  el("schedule").textContent = availabilityExamples[index].schedule;
  choices.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  el("advice").textContent = availabilityExamples[index].advice;
  el("reason").textContent = availabilityExamples[index].reason;
}
chooseDays(selected);
el("write").onclick = () => {
  jd.focus({ preventScroll:true });
  jd.scrollIntoView({ block:"start" });
};

function updateInput() {
  el("message").textContent = "";
  pending = null;
  el("change").hidden = true;
  el("start").textContent = items.length && snapshot === jd.value && el("reference").textContent === background.value
    ? "继续核对" : "开始手动核对";
}
jd.oninput = background.oninput = updateInput;
el("example").onclick = () => {
  demo = true;
  el("input").hidden = true;
  show(0);
};

el("start").onclick = () => {
  if (jd.value.length > 15000 || background.value.length > 10000) {
    el("message").textContent = "输入超长，请精简后重试。";
    (jd.value.length > 15000 ? jd : background).focus();
    return;
  }
  const next = createReview(jd.value);
  if (!next.length) {
    el("message").textContent = "请填写至少一条可核对的招聘要求。";
    jd.focus();
    return;
  }
  if (items.length && snapshot === jd.value && el("reference").textContent === background.value) {
    el("input").hidden = true;
    show(page);
    return;
  }
  const plan = planReview(items, next);
  if (!plan.kept && !plan.removed) return begin(next);
  pending = plan;
  el("change-message").textContent = plan.message;
  el("change").hidden = false;
  el("reuse").hidden = !plan.kept;
  el("change").focus();
};
el("restart").onclick = () => pending && begin(pending.fresh);
el("reuse").onclick = () => pending && begin(pending.merged);
function begin(rows) {
  items = rows;
  snapshot = jd.value;
  el("input").hidden = true;
  el("reference").textContent = background.value;
  updateInput();
  show(0);
}

el("edit").onclick = el("own").onclick = () => {
  demo = false;
  el("review").hidden = true;
  el("cancel").hidden = !items.length;
  el("input").hidden = false;
  updateInput();
  jd.focus();
};
el("restore").onclick = el("cancel").onclick = () => {
  jd.value = snapshot;
  background.value = el("reference").textContent;
  updateInput();
  el("input").hidden = true;
  show(page);
};
el("prev").onclick = () => show(page - 1);
el("next").onclick = () => show(page + 1);

function updateSummary() {
  const s = reviewSummary(activeItems());
  el("summary").textContent = "未分类 " + s.pending + " · 尚未确认满足的硬门槛 " + s.unresolved
    + " · 待补记录的核心能力 " + s.needsEvidence + " · 已忽略 " + s.ignored;
  el("download").disabled = !s.included;
  el("notice").textContent = !s.included ? "已全部忽略，请先恢复至少一项。"
    : demo ? "只导出示例清单和你对它的修改，不含个人草稿。" : "导出各页保留的条目和笔记，不含背景原文。";
}

function add(parent, tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function entry(item, number) {
  const row = add(el("entries"), "article");
  add(row, "h3", number + ". " + item.text);
  const hint = !demo && reviewHint(item.text);
  const prompt = hint && add(row, "p", hint);
  if (prompt) prompt.className = "prompt";
  const fields = add(row, "div");
  fields.className = "fields";
  function choice(title, options, field) {
    const label = add(fields, "label", title);
    const input = add(label, "select");
    for (const value of options) add(input, "option", value);
    input.value = item[field];
    input.onchange = () => {
      item[field] = input.value;
      dirty = true;
      refresh();
      updateSummary();
    };
    return label;
  }
  choice("要求分类", categories, "category");
  const status = choice("我的情况", states, "status");
  const notes = add(row, "label", demo && number === 3 ? "简历可以这样写" : "证据或待问事项");
  const note = add(notes, "textarea");
  note.spellcheck = false;
  note.autocomplete = "off";
  note.value = item.note;
  note.oninput = () => {
    item.note = note.value;
    dirty = true;
    updateSummary();
  };
  function refresh() {
    status.hidden = notes.hidden = item.category === "忽略";
    if (prompt) prompt.hidden = status.hidden;
    note.placeholder = item.status === "待确认" ? "还需核实什么？向谁确认？" : "写下你做过的事、真实结果或实际限制";
  }
  refresh();
}
function show(index) {
  if (!demo) page = index;
  const rows = activeItems();
  const start = index * size, pages = Math.ceil(rows.length / size);
  el("review").toggleAttribute("data-example", demo);
  el("scenario").hidden = el("own").hidden = !demo;
  el("guide").hidden = demo;
  el("compare").hidden = demo || !el("reference").textContent.trim();
  el("own").textContent = jd.value || background.value || items.length ? "返回我的草稿" : "核对我的 JD";
  el("edit").textContent = demo ? el("own").textContent : "返回编辑";
  el("download").textContent = demo ? "下载示例 TXT" : "下载分组清单 TXT";
  el("entries").replaceChildren();
  rows.slice(start, start + size).forEach((item, offset) => entry(item, start + offset + 1));
  el("range").textContent = demo ? "虚构示例 · AI 产品实习生" :
    "第 " + (start + 1) + "–" + Math.min(start + size, rows.length) + " 条，共 " + rows.length + " 条";
  el("pager").hidden = pages < 2;
  el("page").textContent = (index + 1) + " / " + pages;
  el("prev").disabled = index === 0;
  el("next").disabled = index === pages - 1;
  updateSummary();
  el("review").hidden = false;
  el("review").focus({ preventScroll:true });
  el("review").scrollIntoView();
}

el("download").onclick = () => {
  const data = new Blob(["\uFEFF", demo ? "虚构示例 · AI 产品实习生\n" : "", reviewText(activeItems())], { type:"text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(data);
  link.download = demo ? "JD-Lens-虚构示例.txt" : "JD-Lens-手动核对清单.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  el("notice").textContent = "已请求下载。关闭前请确认文件已保存，分享前请检查个人信息。";
};
window.addEventListener("beforeunload", event => {
  if (!dirty && !jd.value && !background.value) return;
  event.preventDefault();
  event.returnValue = true;
});
