import Link from "next/link";
import HistoryOwner from "@/components/history/HistoryOwner";
import HistoryList from "@/components/history/HistoryList";
import AuthControls from "@/components/auth/AuthControls";
import { getHistoryList, formatHistoryTime } from "@/lib/history/queries";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const records = await getHistoryList();
  return <main className="page-shell">
    <header className="page-header">
      <div className="brand-row"><h1 className="history-title">历史记录</h1><AuthControls /></div>
      <p className="intro">保留每次分析的结果，方便回看当时的判断。</p>
      <Link href="/" className="auth-link">返回首页</Link>
    </header>
    {records === null ? <p className="empty-note" role="alert">暂时无法读取历史记录，请稍后再试。</p>
      : records.length === 0 ? <p className="empty-note">还没有分析记录。登录后保存的分析会显示在这里。</p>
      : <HistoryOwner key={records[0].user_id} ownerId={records[0].user_id}>
        <HistoryList records={records.map(({ id, job_title, company, verdict, created_at }) => ({
          id, job_title, company, verdict, created_at, displayTime: formatHistoryTime(created_at),
        }))} />
      </HistoryOwner>}
  </main>;
}
