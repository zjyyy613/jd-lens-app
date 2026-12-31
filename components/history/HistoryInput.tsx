"use client";

import { useEffect, useRef, useState } from "react";

export default function HistoryInput({ title, text, copyLabel }: { title: string; text: string; copyLabel: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function copy() {
    if (timer.current) clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      timer.current = setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("failed");
    }
  }

  return <details className="history-input">
    <summary>{title}</summary>
    <div className="history-input-body">
      <div className="history-copy-row">
        <button type="button" className="auth-secondary" onClick={copy}>{copyLabel}</button>
        <span className="muted" role="status">{status === "copied" ? "已复制" : status === "failed" ? "复制失败，请手动选择文本复制。" : ""}</span>
      </div>
      <p className="history-input-text">{text}</p>
    </div>
  </details>;
}
