"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AnalysisResult as Report } from "@/lib/jd-lens/types";
import { validateAnalysis } from "@/lib/jd-lens/validate-analysis";
import { redactContacts } from "@/lib/jd-lens/privacy";
import { createReview, planReview, type ReviewItem } from "@/lib/jd-lens/manual-review";
import AnalysisResult from "./AnalysisResult";
import AuthControls from "@/components/auth/AuthControls";
import { useAuthStatus, useAuthUserId } from "@/components/auth/AuthProvider";
import { saveAnalysisHistory } from "@/lib/history/actions";
import Icon from "./Icon";
import ManualReview from "./ManualReview";
import DecisionPreview from "./DecisionPreview";

type AnalysisState =
  | { status: "idle" | "loading" }
  | { status: "success"; result: Report; save: "saving" | "saved" | "failed" | "off" }
  | { status: "error"; message: string };

type Draft = { jd: string; background: string; items: ReviewItem[]; page: number };

const template = "专业与年级：\n项目或实践中我负责：\n我用过的工具和具体产出：\n每周到岗天数、可持续时间：";
const failure = "本次未获得可核对的报告。输入已保留，可以点「本地核对」继续，或稍后重试。";

export default function JdLensDemo({ modelAvailable = true, authAvailable = true }: {
  modelAvailable?: boolean; authAvailable?: boolean;
}) {
  const authStatus = useAuthStatus();
  const userId = useAuthUserId();
  const [jd, setJd] = useState("");
  const [background, setBackground] = useState("");
  const [save, setSave] = useState(true);
  const [submission, setSubmission] = useState<"manual" | "ai" | null>(null);
  const submitted = submission !== null;
  const [sendOriginal, setSendOriginal] = useState(false);
  const [manual, setManual] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, setPending] = useState<ReturnType<typeof planReview> | null>(null);
  const unchanged = draft && draft.jd === jd && draft.background === background;
  const changeRef = useRef<HTMLDivElement>(null);
  const manualRef = useRef<HTMLDivElement>(null);
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: "idle" });
  const request = useRef<AbortController | null>(null);
  const jdRef = useRef<HTMLTextAreaElement>(null);
  const backgroundRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const jdLength = jd.trim().length;
  const backgroundLength = background.trim().length;
  const jdError = !jdLength ? "请先填写招聘 JD。" : jdLength > 15000 ? "请将招聘 JD 精简至 15,000 字符以内。" : "";
  const missingBackground = !backgroundLength || background.trim() === template;
  const backgroundError = submission !== "manual" && missingBackground
    ? "请补充你的真实经历，写一段项目或实践也可以。"
    : backgroundLength > 10000 ? "请将背景精简至 10,000 字符以内。" : "";
  const loading = analysis.status === "loading";
  const manualLabel = unchanged ? "继续本地核对" : modelAvailable ? "本地核对" : "开始本地核对";
  const submitLabel = !modelAvailable ? manualLabel : sendOriginal ? "确认发送原文" : "AI 分析岗位";
  const hasContacts = redactContacts(jd) !== jd || redactContacts(background) !== background;

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (pending) changeRef.current?.focus();
  }, [pending]);
  useEffect(() => {
    if (!draft) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft]);
  useEffect(() => {
    if (manual) {
      manualRef.current?.focus({ preventScroll: true });
      manualRef.current?.scrollIntoView({ block: "start" });
    }
  }, [manual]);
  useEffect(() => {
    if (analysis.status === "success") {
      resultRef.current?.focus({ preventScroll: true });
      resultRef.current?.scrollIntoView({ block: "start" });
    }
  }, [analysis.status]);

  function edit() {
    setSendOriginal(false);
    setPending(null);
    if (analysis.status !== "idle") setAnalysis({ status: "idle" });
  }

  function openReview(next: Draft) {
    setSendOriginal(false);
    setPending(null);
    setSubmission(null);
    setDraft(next);
    setManual(true);
  }

  function restore() {
    if (!draft) return;
    if (!unchanged) edit();
    setJd(draft.jd);
    setBackground(draft.background);
    openReview(draft);
  }

  function startManual() {
    if (request.current || manual) return;
    setSendOriginal(false);
    setSubmission(null);
    if (jdError || backgroundLength > 10000) {
      setSubmission("manual");
      (jdError ? jdRef : backgroundRef).current?.focus();
      return;
    }
    if (draft && unchanged) return openReview(draft);
    const plan = planReview(draft?.items ?? [], createReview(jd));
    if (plan.kept || plan.removed) {
      setPending(plan);
      return;
    }
    openReview({ jd, background, items: plan.fresh, page: 0 });
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || manual) return;
    if (!modelAvailable) return startManual();
    setPending(null);
    setSubmission("ai");
    if (jdError || missingBackground || backgroundLength > 10000) {
      (jdError ? jdRef : backgroundRef).current?.focus();
      return;
    }
    if (hasContacts && !sendOriginal) {
      setSendOriginal(true);
      return;
    }
    setSendOriginal(false);
    const controller = new AbortController();
    request.current = controller;
    setAnalysis({ status: "loading" });
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jd, background }), signal: controller.signal,
      });
      const result: unknown = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok) {
        let message = failure;
        if ([400, 403, 413, 415, 429].includes(response.status) && typeof result === "object" && result !== null
          && "error" in result && typeof result.error === "string") message = result.error;
        if (response.status === 500) message = "分析服务暂不可用。你仍可使用本地核对，或联系站点维护者。";
        if (response.status === 504) message = "分析超时，输入已保留。请精简内容后重试。";
        setAnalysis({ status: "error", message });
      } else if (validateAnalysis(result)) {
        const owner = authStatus === "authenticated" && save ? userId : null;
        setAnalysis({ status: "success", result, save: owner ? "saving" : "off" });
        if (owner) {
          const finish = (ok: boolean) => setAnalysis((current) =>
            current.status === "success" && current.result === result
              ? { ...current, save: ok ? "saved" : "failed" } : current);
          // Bind a single snapshot to the account that initiated the request.
          void saveAnalysisHistory(jd, background, result, owner).then(finish, () => finish(false));
        }
      } else setAnalysis({ status: "error", message: failure });
    } catch {
      if (!controller.signal.aborted) setAnalysis({ status: "error", message: "网络连接中断。输入已保留，请检查网络后重试。" });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  return <main className="page-shell workspace" id="top">
    <header className="masthead">
      <div className="brand"><span className="mark" aria-hidden="true" />JD Lens</div>
      <nav aria-label="主导航">
        <a className="inline-link" href="/example" target="_blank" rel="noopener noreferrer" aria-label="查看示例报告（新窗口）"><Icon name="book" />示例报告</a>
        {authAvailable && <AuthControls />}
      </nav>
    </header>
    {manual ? <h1 className="sr-only">本地核对</h1> : <DecisionPreview onStart={() => {
      jdRef.current?.focus({ preventScroll: true });
      jdRef.current?.form?.scrollIntoView({ block: "start" });
    }} />}
    <form className="workbench" onSubmit={analyze} noValidate aria-busy={loading} hidden={manual}>
      <div className="editors">
        <div className="editor">
          <div className="editor-title">
            <label htmlFor="jd"><Icon name="job" size={21} />招聘 JD</label>
            <span id="jd-count" className={jdLength > 15000 ? "over" : ""}>{jdLength.toLocaleString("en-US")} / 15,000</span>
          </div>
          <textarea id="jd" ref={jdRef} value={jd} autoComplete="off" spellCheck={false} readOnly={loading} onChange={(event) => { setJd(event.target.value); edit(); }}
            placeholder={"粘贴想投的岗位，保留“至少”“必须”“优先”这些原话。\n本地核对时，建议每行一条要求。"}
            aria-invalid={submitted && !!jdError} aria-describedby={submitted && jdError ? "jd-count jd-error" : "jd-count"} />
          {submitted && jdError && <p id="jd-error" className="error" role="alert">{jdError}</p>}
        </div>
        <div className="editor">
          <div className="editor-title">
            <label htmlFor="background"><Icon name="user" size={21} />你的背景与经历</label>
            <span id="background-count" className={backgroundLength > 10000 ? "over" : ""}>{backgroundLength.toLocaleString("en-US")} / 10,000</span>
          </div>
          <textarea id="background" ref={backgroundRef} value={background} autoComplete="off" spellCheck={false} readOnly={loading} onChange={(event) => { setBackground(event.target.value); edit(); }}
            placeholder={"没有实习也可以写项目。比如，和同学一起访谈社区居民，我负责把反馈整理成需求清单。每周能到岗 3 天。"}
            aria-invalid={submitted && !!backgroundError} aria-describedby={submitted && backgroundError ? "background-count background-error" : "background-count"} />
          {!background && <button type="button" className="text-action insert-template" disabled={loading} onClick={() => {
            setBackground(template);
            edit();
            backgroundRef.current?.focus();
            requestAnimationFrame(() => backgroundRef.current?.setSelectionRange(6, 6));
          }}><Icon name="file" size={16} />插入填写提纲</button>}
          {submitted && backgroundError && <p id="background-error" className="error" role="alert">{backgroundError}</p>}
        </div>
      </div>
      {hasContacts && <div className="privacy-warning" role="status">
        <span>{sendOriginal ? "仍含疑似敏感信息。再次确认将把原文发送至 DeepSeek。" : "可能包含邮箱、手机号或证件号。请先检查。"}</span>
        <button type="button" className="text-action" disabled={loading} onClick={() => {
          setJd(redactContacts(jd)); setBackground(redactContacts(background)); edit();
        }}>在本页遮盖识别到的信息</button>
      </div>}
      <div className="submit-line">
        <div className="privacy-copy">
          <Icon name="shield" />
          <div>
            {modelAvailable ? <p>本地核对不上传。AI 分析会将两段文字发送至 DeepSeek。</p>
              : <><p>只填 JD 就能逐条核对，标出门槛、证据和待问事项，下载清单。</p>
                <p>内容留在本页。此站点未启用 AI，可查看<a href="/example" target="_blank" rel="noopener noreferrer">完整报告示例</a>。</p></>}
            {modelAvailable && (authStatus === "authenticated" ? <label className="save-choice">
              <input type="checkbox" checked={save} disabled={loading} onChange={(event) => setSave(event.target.checked)} />
              将本次输入和报告保存到我的历史记录
            </label> : <p>{authStatus === "loading" ? "确认登录前提交不会保存到历史。" : "游客不保存历史。请先移除敏感信息。"}</p>)}
          </div>
        </div>
        <div className="submit-actions">
          {loading && <button className="text-action" type="button" onClick={() => {
            request.current?.abort(); request.current = null; setAnalysis({ status: "idle" });
          }}>取消</button>}
          {modelAvailable && !loading && <button className="manual-button" type="button" onClick={startManual}>{manualLabel}</button>}
          <button className="primary-action" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" aria-hidden="true" />正在分析…</> : <><Icon name="search" size={22} />{submitLabel}</>}
          </button>
        </div>
      </div>
      {pending ? <div className="privacy-warning draft-choice" tabIndex={-1} ref={changeRef} role="group" aria-labelledby="change-message">
        <p id="change-message">{pending.message}</p>
        <button type="button" onClick={() => openReview({ jd, background, items: pending.fresh, page: 0 })}>全部重新核对</button>
        {!!pending.kept && <button type="button" className="manual-button" onClick={() => openReview({ jd, background, items: pending.merged, page: 0 })}>沿用相同条目</button>}
        <button type="button" className="text-action" onClick={restore}>返回原清单</button>
      </div> : draft && !loading && <div className="draft-choice">
        <span>核对记录仅保留在当前页，离开前请下载。</span>
        {!unchanged && <button type="button" className="text-action" onClick={restore}>放弃编辑，返回原清单</button>}
      </div>}
      {analysis.status === "error" && <p className="error request-error" role="alert">{analysis.message}</p>}
    </form>
    {manual && draft && <div className="manual-container" ref={manualRef} tabIndex={-1}>
      <ManualReview initialItems={draft.items} initialPage={draft.page} background={missingBackground ? "" : background}
        onEdit={(items, page) => {
          setDraft({ ...draft, items, page });
          setManual(false);
          requestAnimationFrame(() => jdRef.current?.focus());
        }} />
    </div>}
    <div role="status" className="sr-only">{loading ? "正在分析，请稍候。" : analysis.status === "success" ? "已生成分析报告。" : ""}</div>
    {analysis.status === "success" && <div className="fresh-report" ref={resultRef} tabIndex={-1} hidden={manual}>
      <p className="save-state" role="status">{{
        saving: "正在保存到历史记录，请先不要离开页面…",
        saved: "已保存到历史记录。",
        failed: "分析完成，但历史记录保存失败。请下载报告留存。",
        off: "本次未保存到历史记录。修改输入前，可下载报告留存。",
      }[analysis.save]}</p>
      <AnalysisResult result={analysis.result} />
    </div>}
    <footer className="workspace-footer">
      <p>AI 判断可能有遗漏。请以招聘方的要求和你的真实经历为准。</p>
      <a href="https://github.com/zjyyy613/jd-lens-app" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    </footer>
  </main>;
}
