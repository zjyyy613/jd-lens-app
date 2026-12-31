import LoginForm from "@/components/auth/LoginForm";
import { getSupabaseConfig } from "@/lib/supabase/config";

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  return <main className="page-shell login-shell">
    <header className="page-header">
      <h1>登录 JD Lens</h1>
      {getSupabaseConfig() && <>
        <p className="intro">登录后可跨设备回看已保存的 AI 报告和原始输入。</p>
        <p className="demo-note">AI 分析默认保存到历史记录，可在提交前取消勾选。游客分析不会保存。</p>
      </>}
      <p className="demo-note">本地核对和清单勾选进度仅在当前页面保留，离开前请下载。</p>
    </header>
    <LoginForm callbackError={params.error === "callback"} />
  </main>;
}
