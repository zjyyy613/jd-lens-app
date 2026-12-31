import Link from "next/link";
import AnalysisResult from "@/components/jd-lens/AnalysisResult";
import { mockAnalysis, exampleBackground, exampleJd } from "@/lib/jd-lens/mock-analysis";

export const metadata = { title: "建筑学学生投 AI 产品实习生 · JD Lens 示例报告" };

export default function Example() {
  return <main className="page-shell example">
    <header className="masthead">
      <Link href="/" className="brand"><span className="mark" aria-hidden="true" />JD Lens</Link>
      <Link className="auth-link" href="/">分析自己的岗位</Link>
    </header>
    <div className="example-intro">
      <h1>建筑学学生投 AI 产品实习生</h1>
      <p>虚构案例，展示如何把社会实践转化为求职证据。不会调用模型或保存记录。</p>
      <details>
        <summary>查看示例 JD 和候选人背景</summary>
        <h3>招聘 JD</h3><p>{exampleJd}</p><h3>背景与经历</h3><p>{exampleBackground}</p>
      </details>
    </div>
    <AnalysisResult result={mockAnalysis} sample />
    <footer className="disclaimer"><Link href="/" className="auth-link">返回首页，分析自己的岗位</Link></footer>
  </main>;
}
