"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteAnalysisHistory } from "@/lib/history/actions";
import type { HistorySummary } from "@/lib/history/queries";
import styles from "./HistoryList.module.css";

type Entry = Omit<HistorySummary, "user_id"> & { displayTime: string };

export default function HistoryList({ records }: { records: Entry[] }) {
  const [search, setSearch] = useState("");
  const [verdict, setVerdict] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "failed" | "removed">("idle");
  const busy = status === "busy";
  const [deleted, setDeleted] = useState<string[]>([]);
  const query = search.trim().toLowerCase();
  const matches = records.filter((entry) => !deleted.includes(entry.id)
    && (!verdict || verdict === entry.verdict)
    && [entry.job_title || "未识别岗位名称", entry.company || ""].some((value) => value.toLowerCase().includes(query)));

  function confirm(id: string | null) {
    setConfirmId(id);
    setStatus("idle");
  }

  async function remove() {
    if (!confirmId || busy) return;
    setStatus("busy");
    try {
      if (await deleteAnalysisHistory(confirmId)) {
        setDeleted((previous) => [...previous, confirmId]);
        setConfirmId(null);
        setStatus("removed");
      } else setStatus("failed");
    } catch {
      setStatus("failed");
    }
  }

  return <>
    <div className={styles.filters}>
      <input type="search" id="history-search" autoComplete="off" placeholder="搜索岗位或公司" aria-label="搜索岗位或公司"
        value={search} disabled={busy} onChange={(event) => { setSearch(event.target.value); confirm(null); }} />
      <select id="history-verdict" aria-label="按投递建议筛选" value={verdict} disabled={busy}
        onChange={(event) => { setVerdict(event.target.value); confirm(null); }}>
        <option value="">全部建议</option>
        <option>建议投递</option>
        <option>有条件投递</option>
        <option>暂不建议投递</option>
      </select>
      {(search || verdict) && <button type="button" className="auth-secondary" disabled={busy}
        onClick={() => { setSearch(""); setVerdict(""); confirm(null); }}>清空筛选</button>}
    </div>
    <p className={styles.count} role="status">{status === "removed" && "已删除这条记录。"}{matches.length ? `显示 ${matches.length} 条记录，最新在前` : "没有符合条件的记录。"}</p>
    <ul className="history-list">
      {matches.map((entry) => <li key={entry.id} className={styles.item}>
        <Link href={`/history/${entry.id}`} className="history-card" prefetch={false}>
          <h2>{entry.job_title || "未识别岗位名称"}</h2>
          <p>{entry.company && <>{entry.company} · </>}<span className="history-verdict">{entry.verdict}</span></p>
          <time dateTime={entry.created_at}>{entry.displayTime}（北京时间）</time>
        </Link>
        {confirmId !== entry.id ? <button type="button" className={styles.remove}
          aria-label={`删除 ${entry.company || ""} ${entry.job_title || "未识别岗位名称"} ${entry.displayTime} 的记录`}
          disabled={busy} onClick={() => confirm(entry.id)}>删除</button>
          : <div className={styles.confirm}>
            <p role="alert">删除后，这条记录中的招聘 JD、个人背景和分析结果都无法恢复。</p>
            <button type="button" className="auth-secondary" disabled={busy} onClick={() => confirm(null)}>取消</button>
            <button type="button" className={styles.danger} disabled={busy} onClick={remove}>{busy ? "正在删除…" : "确认删除"}</button>
            {status === "failed" && <p className="error" role="alert">无法确认删除结果，请刷新页面核对记录后再试。</p>}
          </div>}
      </li>)}
    </ul>
  </>;
}
