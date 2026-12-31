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
      <h1>没做过产品实习，社区访谈算经验吗？</h1>
      <p>一名建筑学大三学生想投 AI 产品实习生。课表还没确定，先看他已经有哪些证据。以下是虚构示例，不调用模型，也不会保存记录。</p>
      <section id="evidence" className="evidence-example" aria-labelledby="evidence-title">
        <h2 id="evidence-title">把一次社区调研写进简历</h2>
        <p>岗位要求「参与用户需求分析，整理用户反馈」。简历只写「参加过社区调研」，招聘方很难知道你做了哪一步。</p>
        <blockquote>在社区更新项目中，与队友分工访谈居民，负责将访谈反馈整理成需求清单，并参与团队汇报。</blockquote>
        <p>这句话交代了访谈对象、个人分工和交付物，能支持<a href="#requirement-r3">需求分析这项要求</a>。正式产品实习仍然是缺少的加分项。</p>
        <p className="writing-note">这是基于示例经历的写法。换成你的项目时，只保留自己确实做过、也能在面试中讲清楚的部分。</p>
      </section>
      <details>
        <summary>查看示例 JD 和候选人背景</summary>
        <h3>招聘 JD</h3><p>{exampleJd}</p><h3>背景与经历</h3><p>{exampleBackground}</p>
      </details>
    </div>
    <AnalysisResult result={mockAnalysis} sample />
    <footer className="disclaimer"><Link href="/" className="auth-link">返回首页，分析自己的岗位</Link></footer>
  </main>;
}
