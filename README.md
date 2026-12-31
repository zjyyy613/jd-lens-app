# JD Lens · 这份工作，值得你花一晚改简历吗？

**[立即体验](https://zjyyy613.github.io/jd-lens-app/)**　·　[看 30 秒演示](https://zjyyy613.github.io/jd-lens-app/press/jd-lens.mp4)　·　[下载离线版](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.2/JD-Lens.html)　·　[English](README.en.md)　·　[MIT](LICENSE)

[![JD Lens · 写着“经验优先”，没实习过能投吗？点开试试同一份岗位的两种出勤安排。](docs/press/cover.png)](https://zjyyy613.github.io/jd-lens-app/)

**试试把「只能去 2 天」切换成「能去 3 天」。** 招聘要求没变，下一步却从「先问排班」变成了「找一段能证明自己会整理用户反馈的经历」。

找第一份实习、跨专业求职或转行时，把招聘要求和经历放在一起。JD Lens 帮你拆分要求，你逐条标记哪些是门槛、哪段经历能证明你做过，最后带走一份[投递前清单](docs/press/checklist.txt)。体验站免费、免登录，输入只在浏览器里处理。

## 没做过产品实习，也能投吗？

> AI 产品实习生 · 每周**至少**到岗 3 天，有产品实习经历**优先**。

在这份虚构的 JD 里，「至少」划出了门槛，「优先」表示加分。

| 你的情况 | 现在最值得做的事 |
| --- | --- |
| 每周只能去 2 天 | **先问招聘方**「我在学期内每周能稳定到岗两天，这个岗位可以接受吗？」 |
| 每周能去 3 天 | **继续准备**。出勤达标，经验是加分项。接下来给「整理用户反馈」找一条证据。 |
| 课表还没定 | **先保留机会**。把出勤标为待确认，查课表、算通勤，再答复招聘方。 |

<details>
<summary>看 12 秒动图，比较三种课表对应的建议</summary>

<a href="https://zjyyy613.github.io/jd-lens-app/"><img src="docs/press/demo.gif" width="520" alt="每周两天先问排班，三天继续准备，课表未定先确认出勤。点击在浏览器里亲自试试。"></a>

</details>

## 没实习过，简历还能写什么？

示例里的建筑学学生只写了「参加过社区调研」。岗位要找会整理用户反馈的人，招聘方却看不出这名同学在团队里做了什么。

遇到「整理用户反馈」，JD Lens 会问你 **“你问过谁，整理出了哪些需求，交给了谁？”** 这名同学回想了一下，把同一段经历写得更具体了。

> 在社区更新项目中，与队友分工访谈居民，负责将访谈反馈整理成需求清单，并参与团队汇报。

这段经历能说明你做过需求整理。正式产品实习这一项，仍然如实标为「未满足」。[看自部署版的完整示例报告](docs/example.txt)，看看为什么出勤和数据分析仍需确认，以及投递前最该做的两件事。

## 换成你正在犹豫的岗位

1. [打开体验站](https://zjyyy613.github.io/jd-lens-app/)，点「核对我的 JD」，粘贴职位描述，尽量每行一项。想在断网时用，可以[下载单文件版](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.2/JD-Lens.html)，用浏览器打开。
2. 工具会拆分、去重，在部分原文下给出提示。例如「每周至少 3 天，5 天优先」会提醒你分开核对最低要求和加分项。你决定每条的分类和满足情况，写下证据或待问的问题。
3. 下载按硬门槛、核心能力和加分项分组的 TXT。先看还有哪些门槛待确认，再把能在面试里讲清楚的经历写进简历。

**换岗位时**，点「返回编辑」即可修改 JD 和背景。已有笔记时，可以重新核对，或只沿用原文相同的条目。换公司、换课表后，记得重新判断出勤和通勤条件。

**体验站和离线版**只在当前页面运行。提示来自本地关键词规则，可能漏掉或误解语境。这两个版本不会上传经历、调用 AI 或自动保存。刷新或关闭前请下载清单。[查看单文件源码](offline/JD-Lens.html)

**自部署网页版**还可以用 AI 逐条比对 JD 和经历。报告会区分招聘方明确写出的要求、从职责推断的能力，以及你提供的直接或可迁移证据。点击建议下的「对应要求」就能回到原文。新报告里的 JD 引文必须能在你粘贴的内容中找到。引文能对上，推断仍可能出错。你可以勾选行动、复制清单、下载 TXT 或打印成 PDF。报告不预测录用概率。

<details>
<summary>查看网页版输入和报告截图</summary>

![建筑学学生对照 AI 产品实习生的招聘要求和自己的项目经历](docs/workspace.png)

![示例报告中的投递建议与依据](docs/verdict.png)

</details>

## 运行自部署网页版

需要 Node.js 24 和 npm。无需环境变量即可使用本地核对及示例报告。

```bash
git clone https://github.com/zjyyy613/jd-lens-app.git
cd jd-lens-app
npm ci
npm run dev
```

打开 [首页](http://localhost:3000) 或 [示例报告](http://localhost:3000/example)。启用 AI 时，在项目根目录的 `.env.local` 中设置 `DEEPSEEK_API_KEY` 并重启服务。点击 AI 分析时，JD 和经历会经应用服务端发送给 DeepSeek，可能产生费用。游客分析无需 Supabase。

详细步骤见 [自部署、登录、数据与限流](docs/setup.md)。公开部署前，请先设置模型预算和访问控制。内置限流仅在单个运行实例内生效。

## 保护你的经历

尽量只贴与岗位有关的事实。自部署网页版会提示部分常见的邮箱、中国大陆手机号和身份证号，允许在本机遮盖。检测可能漏掉姓名、地址、变形号码和其他敏感内容，请自行检查。

游客分析不写入应用历史。配置 Supabase 并登录后，AI 分析默认尝试将输入和报告保存到 Supabase，可在提交前取消勾选。历史列表支持搜索、筛选和确认删除单条记录。导出不会附上完整的原始背景字段，报告和笔记仍可能包含个人信息。**请勿把真实简历、密钥或带身份信息的截图贴进 Issue。**

## 开发与反馈

项目使用 Next.js App Router、TypeScript 和 React。体验站、单文件和自部署版共用 [拆分与清单逻辑](lib/jd-lens/manual-review.ts)。AI 链路由 [提示词](lib/jd-lens/system-prompt.ts)、[结构约束](lib/jd-lens/analysis-schema.ts) 和 [输出校验](lib/jd-lens/validate-analysis.ts) 组成。验证失败时不会用示例冒充分析结果。

```bash
npm run check    # ESLint、类型检查、原生测试、生产构建
npm run offline  # 重新生成体验站和离线版 HTML
```

如果发现「优先」被错判成硬门槛，或一段经历被过度解读，请用一句虚构的 JD 和一段虚构背景[提交案例](https://github.com/zjyyy613/jd-lens-app/issues/new/choose)。[贡献指南](CONTRIBUTING.md) 说明了如何添加回归测试。

如果它帮你拿定了主意，欢迎在本仓库点个 **Star**。想把这个例子讲给同学听，可以直接用[三张案例海报和 30 秒短片](docs/press/README.md)。

[MIT License](LICENSE)
