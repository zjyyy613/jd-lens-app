import Link from "next/link";
import AuthControls from "@/components/auth/AuthControls";
import AnalysisResult from "@/components/jd-lens/AnalysisResult";
import HistoryOwner from "@/components/history/HistoryOwner";
import HistoryInput from "@/components/history/HistoryInput";
import { getHistoryDetail, formatHistoryTime } from "@/lib/history/queries";

export const dynamic = "force-dynamic";

export default async function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await getHistoryDetail(id);
  return <main className="page-shell">
    <header className="page-header">
      <div className="brand-row"><h1 className="history-title">分析记录</h1><AuthControls /></div>
      <Link href="/history" className="auth-link">返回历史记录</Link>
    </header>
    {record ? <HistoryOwner key={record.id} ownerId={record.user_id}>
      <h2>{record.job_title ?? "未识别岗位名称"}</h2>
      {record.company && <p>{record.company}</p>}
      <p className="muted"><time dateTime={record.created_at}>{formatHistoryTime(record.created_at)}（北京时间）</time></p>
      <div className="history-inputs">
        <HistoryInput key={`${record.id}-jd`} title="原始招聘 JD" text={record.jd_text} copyLabel="复制 JD" />
        <HistoryInput key={`${record.id}-background`} title="当时候选人背景" text={record.candidate_background} copyLabel="复制背景" />
      </div>
      <AnalysisResult result={record.analysis_result} />
    </HistoryOwner> : <p className="empty-note" role="alert">记录不存在或暂时无法读取。</p>}
    <footer className="disclaimer">此页展示当时保存的分析快照，不会重新分析。AI 判断可能存在遗漏或误判，请结合招聘方要求与真实情况使用。</footer>
  </main>;
}
