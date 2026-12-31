import { useRef, useState } from "react";
import {
  categories, reviewHint, reviewSummary, reviewText, states, type ReviewItem,
} from "@/lib/jd-lens/manual-review";
import Icon from "./Icon";
import styles from "./ManualReview.module.css";

const pageSize = 5;

export default function ManualReview({ initialItems, initialPage, background, onEdit }: {
  initialItems: ReviewItem[]; initialPage: number; background: string;
  onEdit: (items: ReviewItem[], page: number) => void;
}) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(initialPage);
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const reference = useRef<HTMLElement>(null);
  const summary = reviewSummary(items);
  const start = page * pageSize;
  const pages = Math.ceil(items.length / pageSize);

  function patch(index: number, change: Partial<ReviewItem>) {
    setNotice("");
    setItems((current) => {
      const next = current.slice();
      next[index] = { ...current[index], ...change };
      return next;
    });
  }

  function download() {
    const data = new Blob(["\uFEFF", reviewText(items)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = "JD-Lens-手动核对清单.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNotice("已请求下载，分享前请检查笔记中的个人信息。");
  }

  function turn(next: number) {
    setPage(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }

  return <>
    <button className="text-action" type="button" onClick={() => onEdit(items, page)}><Icon name="undo" />返回编辑</button>
    <section className={styles.review} aria-label="手动核对">
    <h2>手动核对清单</h2>
    <p className={styles.hint}>本地核对不上传，不调用 AI。返回编辑会保留进度，关闭或刷新前请下载清单。</p>
    {!items.length ? <p className={styles.empty}>未找到可核对的文字。请在 JD 中补充岗位职责或任职要求。</p> :
      <div className={styles.layout}>
        <aside className={styles.reference} ref={reference} tabIndex={-1}>
          <h3>核对摘要</h3>
          <dl aria-live="polite">
            <div><dt>未分类</dt><dd>{summary.pending}</dd></div>
            <div><dt>尚未确认满足的硬门槛</dt><dd>{summary.unresolved}</dd></div>
            <div><dt>待补记录的核心能力</dt><dd>{summary.needsEvidence}</dd></div>
            <div><dt>已忽略</dt><dd>{summary.ignored}</dd></div>
          </dl>
          <button type="button" onClick={download} disabled={!summary.included}>
            <Icon name="download" size={17} />下载清单 TXT
          </button>
          <p className={styles.hint} role="status">{notice || (summary.included
            ? "包含各页保留的条目和笔记，不含背景原文。"
            : "已忽略全部条目。更改任一分类即可恢复。")}</p>
          {background.trim() && <details>
            <summary>对照我的背景与经历</summary>
            <p tabIndex={0}>{background}</p>
          </details>}
        </aside>
        <div>
          <h3 ref={heading} tabIndex={-1} className={styles.heading}>JD 原文 · 第 {start + 1}–{Math.min(start + pageSize, items.length)} 条，共 {items.length} 条</h3>
          <p className={styles.hint}>按换行、分号和句号拆分去重。标题或福利可忽略。“优先”通常属于加分项，没提到的经历先选待确认。</p>
          <ol start={start + 1}>
            {items.slice(start, start + pageSize).map((item, offset) => {
              const number = start + offset;
              const ignored = item.category === "忽略";
              const hint = !ignored && reviewHint(item.text);
              return <li key={number} className={styles.entry}>
                <h4><span>{String(number + 1).padStart(2, "0")}</span>{item.text}</h4>
                {hint && <p className={styles.prompt}>{hint}</p>}
                <div className={styles.fields}>
                  <label>要求分类
                    <select value={item.category} onChange={(event) =>
                      patch(number, { category: event.target.value as ReviewItem["category"] })}>
                      {categories.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </label>
                  {!ignored && <label>我的情况
                    <select value={item.status} onChange={(event) =>
                      patch(number, { status: event.target.value as ReviewItem["status"] })}>
                      {states.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </label>}
                </div>
                {!ignored && <label>证据或待问事项
                  <textarea value={item.note} rows={2} autoComplete="off" spellCheck={false}
                    placeholder={item.status === "待确认" ? "还需核实什么？可以向谁确认？" : "写下你亲自做过的事、结果或实际限制"}
                    onChange={(event) => patch(number, { note: event.target.value })} />
                </label>}
              </li>;
            })}
          </ol>
          {pages > 1 && <nav aria-label="核对清单分页" className={styles.pager}>
            <button type="button" disabled={!page} onClick={() => turn(page - 1)}>上一页</button>
            <span>{page + 1} / {pages}</span>
            <button type="button" disabled={page + 1 >= pages} onClick={() => turn(page + 1)}>下一页</button>
          </nav>}
          <button type="button" className={styles.back} onClick={() => {
            reference.current?.focus({ preventScroll: true });
            reference.current?.scrollIntoView({ block: "start" });
          }}><Icon name="up" size={16} />返回摘要与下载</button>
        </div>
      </div>}
    </section>
  </>;
}
