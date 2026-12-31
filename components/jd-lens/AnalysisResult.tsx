"use client";

import { useState } from "react";
import type { AnalysisResult as Report } from "@/lib/jd-lens/types";
import { actionText, gapLabels, importanceLabels, reportText, requirementLabels } from "@/lib/jd-lens/report";
import RequirementGroup from "./RequirementGroup";
import Icon from "./Icon";

export default function AnalysisResult({ result, sample = false }: { result: Report; sample?: boolean }) {
  const { job, requirements, gaps, recommendation } = result;
  const actions = recommendation.pre_apply_actions;
  const [done, setDone] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState("");

  function download() {
    const data = new Blob(["\uFEFF", reportText(result, done, sample)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = sample ? "JD-Lens-示例报告.txt" : "JD-Lens-岗位分析.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNotice("已请求下载文本报告，分享前请检查其中的个人经历。");
  }

  async function copyActions() {
    try {
      await navigator.clipboard.writeText(actionText(result, done));
      setNotice("已复制清单，包含当前勾选进度。");
    } catch {
      setNotice("复制失败。请手动选择清单文字，或下载报告。");
    }
  }

  function related(ids: string[]) {
    if (!ids.length) return null;
    return <div className="related"><span>对应要求</span>{[...new Set(ids)].map((id) => {
      const item = requirements.find((requirement) => requirement.id === id);
      return item ? <a href={`#requirement-${encodeURIComponent(id.toWellFormed())}`} key={id}>{item.requirement}</a> : null;
    })}</div>;
  }

  return <section className="results" aria-labelledby="results-heading">
    <div className="results-heading">
      <h2 id="results-heading">{sample ? "示例报告" : "分析报告"}</h2>
      <div className="report-tools">
        <button className="text-action" onClick={download}><Icon name="download" />下载报告</button>
        <button className="text-action" onClick={() => window.print()}><Icon name="print" />打印 / PDF</button>
      </div>
    </div>
    <p role="status" className="report-notice">{notice.startsWith("已请求") && notice}</p>
    <section className="verdict-panel" aria-labelledby="verdict-heading">
      <p className="eyebrow">{[job.title ?? "未注明岗位", job.company, job.location].filter(Boolean).join(" · ")}</p>
      <h3 id="verdict-heading">{recommendation.verdict}</h3>
      <p className="verdict-summary">{recommendation.summary}</p>
      <ul className="key-reasons">{recommendation.key_reasons.map((item, index) =>
        <li key={index}>{item.reason}{related(item.related_requirement_ids)}</li>)}</ul>
    </section>
    <nav className="report-nav" aria-label="报告目录">
      <a href="#actions-heading">投递清单 <b>{actions.length}</b></a>
      <a href="#requirements-heading">逐项核对 <b>{requirements.length}</b></a>
      <a href="#gaps-heading">关键缺口 <b>{gaps.length}</b></a>
      <a href="#mission-heading">岗位概览</a>
      <a href="#results-heading" aria-label="回到报告顶部"><Icon name="up" /></a>
    </nav>
    <section className="result-section" aria-labelledby="actions-heading">
      <div className="section-head">
        <h2 id="actions-heading">投递前清单</h2>
        {actions.length > 0 && <button className="text-action" onClick={copyActions}><Icon name="copy" />复制清单</button>}
      </div>
      <p role="status" className="report-notice">{!notice.startsWith("已请求") && notice}</p>
      {actions.length ? <>
        <p className="check-progress" aria-live="polite">已完成 {done.size} / {actions.length} <span>勾选仅在本页保留，可随报告下载。</span></p>
        <ol className="action-list">{actions.map((item, index) =>
          <li key={index}>
            <label><input type="checkbox" checked={done.has(index)} onChange={() => {
              const next = new Set(done);
              if (next.has(index)) next.delete(index); else next.add(index);
              setDone(next);
              setNotice("");
            }} /><span>{item.action}</span></label>
            <p>{item.why}</p>{related(item.related_requirement_ids)}
          </li>)}</ol>
      </> : <p className="empty-note">暂无必须在投递前补齐的关键项。</p>}
    </section>
    <section className="result-section" aria-labelledby="requirements-heading">
      <h2 id="requirements-heading">逐项核对</h2>
      <p className="section-intro">对照 JD 原文与个人经历。没有提供的信息，会标为待确认。</p>
      {(["hard_gate", "must_have", "nice_to_have"] as const).map((type) =>
        <RequirementGroup key={type} title={requirementLabels[type]}
          description={{ hard_gate: "先确认能否满足申请条件", must_have: "完成这份工作需要的能力", nice_to_have: "缺少加分项也可以考虑投递" }[type]}
          requirements={requirements.filter((item) => item.type === type)} />)}
    </section>
    <section className="result-section" aria-labelledby="gaps-heading">
      <h2 id="gaps-heading">关键缺口</h2>
      <div className="gap-list">{gaps.length ? gaps.map((gap, index) =>
        <article className="gap-card" key={index}>
          <div className="gap-meta"><span className="gap-type">{gapLabels[gap.gap_type]}</span>
            <span className={`gap-importance gap-importance-${gap.importance}`}>{importanceLabels[gap.importance]}</span></div>
          <h3>{gap.gap}</h3><p>{gap.assessment}</p>{related(gap.related_requirement_ids)}
        </article>) : <p className="empty-note">暂无需要重点关注的缺口。</p>}</div>
    </section>
    <section className="result-section" aria-labelledby="mission-heading">
      <h2 id="mission-heading">岗位概览</h2>
      <p className="mission">{job.core_mission}</p>
      <div className="job-columns">{[{ title: "主要职责", items: job.main_responsibilities }, { title: "岗位关注什么", items: job.evaluation_focus }].map((group) =>
        <div key={group.title}><h3>{group.title}</h3><ul className="job-list">{group.items.map((item, index) =>
          <li key={index}><span className={`basis ${item.basis === "inferred" ? "basis-inferred" : ""}`}>{item.basis === "explicit" ? "JD 明确" : "职责推断"}</span><p>{item.text}</p></li>)}
        </ul></div>)}</div>
    </section>
  </section>;
}
