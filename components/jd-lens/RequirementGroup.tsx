import type { Requirement } from "@/lib/jd-lens/types";
import { statusLabels, evidenceLabels } from "@/lib/jd-lens/report";

export default function RequirementGroup({ title, description, requirements }: { title: string; description: string; requirements: Requirement[] }) {
  return <div className="requirement-group">
    <div className="group-heading"><h3>{title}</h3><p>{description}</p></div>
    {requirements.length === 0 ? <p className="empty-note">暂无此类要求。</p> : requirements.map((item) => <article className="requirement-card" key={item.id} id={`requirement-${item.id}`}>
      <div className="requirement-heading"><h4>{item.requirement}</h4><span className={`status status-${item.candidate_status}${item.type === "nice_to_have" && item.candidate_status === "not_met" ? " status-optional" : ""}`}>{statusLabels[item.candidate_status]}</span></div>
      <div className="requirement-details">
        <div><p className="detail-label">JD 依据 <span className={`basis ${item.basis === "inferred" ? "basis-inferred" : ""}`}>{item.basis === "explicit" ? "JD明确" : "职责推断"}</span></p><blockquote>{item.jd_evidence}</blockquote></div>
        <div><p className="detail-label">候选人证据</p>{item.candidate_evidence.length ? <ul className="evidence-list">{item.candidate_evidence.map((evidence, index) => <li key={index}><span className={`evidence-label evidence-${evidence.type}`}>{evidenceLabels[evidence.type]}</span><p>{evidence.text}</p></li>)}</ul> : <p className="muted">尚未提供相关信息，不能据此判断不具备。</p>}</div>
      </div>
      <div className="assessment"><span className="detail-label">判断说明</span><p>{item.assessment}</p></div>
    </article>)}
  </div>;
}
