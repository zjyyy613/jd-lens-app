# JD Lens · Is this job worth an evening of résumé edits?

**“Prior experience preferred” can make you skip a role you could apply for. A three-day attendance requirement can cost you an evening if you catch it too late.**

JD Lens helps students and career changers check the dealbreakers first, then find evidence in coursework, projects and previous roles. The interface and reports are in Simplified Chinese.

**[Download the offline checklist](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.2/JD-Lens.html)** · [Read the full sample](docs/example.txt) · [简体中文](README.md) · [MIT](LICENSE)

<picture>
  <source media="(max-width: 700px)" srcset="docs/decision-small.gif">
  <img alt="The offline demo changes its advice for two days, three days and an unknown timetable." src="docs/decision.gif">
</picture>

## No product internship yet. Should I apply?

> AI product intern · At least **three days a week**. Previous product internship **preferred**.

- **Only two days available?** Ask whether the team can accommodate that schedule before tailoring your résumé.
- **Three days available?** You meet the attendance requirement. Look for evidence that you can do the work.
- **Still waiting for your timetable?** Mark attendance as unconfirmed. Check classes and travel time before making a commitment.

In this fictional case, an architecture student wrote “Took part in community research.” The role calls for organizing user feedback. A prompt asks who they spoke with, what they put together and who used it. The same work becomes a much clearer résumé entry.

> Interviewed residents with teammates on a neighborhood renewal project, turned interview notes into a list of needs and presented the findings with the team.

This supports one skill. The preferred internship is still marked as missing. [Read the full example](docs/example.txt) to see the evidence behind the recommendation.

## Try your own posting

1. Open [JD-Lens.html](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.2/JD-Lens.html) in a browser. Choose a schedule and click **看填写好的示例** to see a filled checklist. No account, API key or installation required.
2. Click **核对我的 JD**, paste the posting and choose **开始手动核对**. Local rules split and deduplicate requirements and show prompts for common phrases. Check each prompt in context. You decide the category and status.
3. Add evidence or questions for the recruiter. Download your grouped text checklist before leaving the page. The [standalone file](offline/JD-Lens.html) runs offline and does not store progress.

Use **返回编辑** to revise the posting or your background. If you have already marked up the checklist, you can start fresh or explicitly reuse notes for identical requirements. Recheck them when your schedule or employer changes.

The self-hosted web app can also compare the posting and your background using AI. New reviews check that quoted requirements occur in your posting. Verify the interpretation yourself. Follow the references in the report back to individual requirements and export the next steps as text or print to PDF.

## Run the web app

Use Node.js 24 and npm to start the app.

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
