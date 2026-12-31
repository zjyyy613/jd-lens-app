# JD Lens

[简体中文](README.md) · [Download the offline file](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.0/JD-Lens.html) · [Sample report](docs/example.txt) · [MIT](LICENSE)

JD Lens helps internship applicants and career changers decide what to verify before applying. Compare each requirement in a job description with evidence from your projects, coursework and past roles. The interface and generated reports are currently in Simplified Chinese.

![A student comparing community research experience with an AI product internship](docs/workspace.png)

## Try it without an account

Download [JD-Lens.html](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.0/JD-Lens.html) and open it in a browser. Click **填入虚构示例** to load the fictional example, then **开始手动核对** to review each line. Choose a category and a status, add notes, and download the grouped checklist as a text file. This standalone file runs offline. It makes no model calls and does not persist your progress.

A posting might require **three days per week** and prefer **prior product experience**. Check your actual timetable first. If you interviewed residents for an architecture project, the interview notes may support user research skills. They do not establish that you held a product internship.

## Run the web app

With Node.js 24 and npm:

```bash
git clone https://github.com/zjyyy613/jd-lens-app.git
cd jd-lens-app
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) for the manual tool or [the fictional example](http://localhost:3000/example) to explore a complete report. No keys are required for either. Run `npm run check` for lint, type checking, offline tests and a production build.

- **Optional AI review.** Set `DEEPSEEK_API_KEY` in `.env.local` and restart. Both inputs go to DeepSeek through your server. Usage may incur charges. Verify all conclusions against the job description. There is no hiring probability score.
- **Optional history.** Configure Supabase using the [setup guide in Chinese](docs/setup.md). Signed-in AI reviews save inputs and results by default unless you opt out before submitting. Guest reviews do not write history. Each saved entry can be deleted.
- **Privacy.** Remove sensitive information yourself. Local pattern checks cannot detect everything. Exported reports and notes may contain personal details. Use synthetic examples in [issues](https://github.com/zjyyy613/jd-lens-app/issues/new/choose).

The app has per-instance request limits. Set up a separate budget and access controls before offering it as a public service. See [contributing](CONTRIBUTING.md) and the [MIT license](LICENSE).
