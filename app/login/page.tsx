import LoginForm from "@/components/auth/LoginForm";

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const params = await searchParams;
  return <main className="page-shell login-shell">
    <header className="page-header">
      <h1>登录 JD Lens</h1>
      <p className="intro">登录后可以保存分析记录，并在手机和电脑之间同步。</p>
      <p className="demo-note">游客也可分析。登录后可在提交前关闭本次历史保存。</p>
      <p className="demo-note">微信、QQ 等内置浏览器中登录无响应时，请用系统浏览器打开。</p>
    </header>
    <LoginForm callbackError={params.error === "callback"} />
  </main>;
}
