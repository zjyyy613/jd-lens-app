"use client";

import { useState } from "react";
import { availabilityExamples as examples } from "@/lib/jd-lens/availability";

export default function DecisionPreview({ onStart }: { onStart: () => void }) {
  const [selected, setSelected] = useState(1);
  const example = examples[selected];

  return <section className="workspace-intro" aria-labelledby="intro-title">
    <div className="intro-copy">
      <h1 id="intro-title">这份工作，值得你<br />花一晚改简历吗？</h1>
      <p>先分清哪些是硬门槛、哪些是加分项。再对照岗位，找出课程、项目和实习里值得写进简历的细节。</p>
      <div className="intro-actions">
        <button type="button" onClick={onStart}>核对我的 JD</button>
        <a href="/example#evidence" target="_blank" rel="noopener noreferrer">看社区访谈怎么写进简历</a>
      </div>
    </div>
    <div className="decision-preview">
      <div className="preview-caption">AI 产品实习生<span>虚构示例</span></div>
      <p className="job-excerpt">每周<mark>至少到岗 3 天</mark>，有产品实习经历<mark>优先</mark>。</p>
      <div role="group" aria-labelledby="availability">
        <p id="availability">假设你没有产品实习经历，每周能到岗几天？</p>
        <div className="availability-options">
          {examples.map(({ choice }, index) =>
            <button type="button" key={choice} aria-pressed={index === selected}
              onClick={() => setSelected(index)}>{choice}</button>)}
        </div>
      </div>
      <div role="status" aria-atomic="true" className="decision-outcome">
        <strong>{example.advice}</strong>
        <p>{example.reason}</p>
      </div>
    </div>
  </section>;
}
