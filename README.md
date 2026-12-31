# JD Lens · 这个岗位，值得投吗？

[English](README.en.md) · [下载离线版](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.0/JD-Lens.html) · [阅读完整示例](docs/example.txt) · [配置 AI 与登录](docs/setup.md) · [MIT](LICENSE)

**把招聘要求拆开，拿自己的真实经历逐条核对。** 适合找实习、跨专业或转方向时，判断哪些条件会卡住投递，哪些经历值得写进简历，哪些信息应该先问招聘方。

最简单的用法是下载 [JD-Lens.html](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.0/JD-Lens.html)，保存到电脑后用浏览器打开，点「填入虚构示例」。**不用安装、不用注册、不用 API Key，断网也能做手动核对。** 也可以先[检查这份 HTML 的源代码](offline/JD-Lens.html)。

![JD Lens 网页版。左边是 AI 产品实习生的招聘要求，右边是建筑学学生的社区访谈和个人项目经历。](docs/workspace.png)

## 一个跨专业的例子

建筑学大三，做过社区访谈和个人 AI 项目，没做过正式产品实习。遇到下面这份 JD，应该先补什么？

| 招聘原文 | 怎么看 | 下一步 |
| --- | --- | --- |
| 每周至少实习 3 天 | 硬性门槛。没写课表，先标为待确认 | 核对课表，算上通勤后还能到岗几天 |
| 参与用户需求分析，整理用户反馈 | 社区访谈可以作为可迁移证据 | 展示如何把不同居民的反馈整理成需求 |
| 有 To B / AI 产品相关实习经历优先 | 加分项。缺少这项经历仍可考虑投递 | 不要把个人项目写成正式实习 |

这个虚构案例的结论是**有条件投递**。先确认出勤，再用一页纸讲清个人项目解决了什么问题、取舍了什么、怎样验证。报告中的理由都可以点回相应要求。

<details>
<summary>展开查看示例报告截图</summary>

![示例报告中的投递建议与依据](docs/verdict.png)

[查看文字版，含 7 条要求、3 个缺口与 2 个投递前行动](docs/example.txt)

</details>

## 选一种用法

| 我想做什么 | 从哪里开始 | 输入会发到哪里 |
| --- | --- | --- |
| 马上核对一份 JD | [单文件离线版](offline/JD-Lens.html)，或网页版的「本地核对」 | 核对内容留在当前页面 |
| 看一份完整报告 | 启动网页版，点「示例报告」 | 固定虚构示例，不请求模型 |
| 让 AI 帮我逐项找依据 | 配置服务端 DeepSeek Key，在网页里点「AI 分析岗位」 | JD 和经历经应用服务端发送到 DeepSeek |
| 跨设备回看 | 可选配置 Supabase，登录后选择是否保存 | 开启时把该次输入和报告保存到 Supabase |

- **手动核对**按换行、分号和中文句号拆分去重。你来标记硬门槛、核心能力和加分项，写下证据或待问事项。它不猜测你的能力。混在同一句的多个条件请先分行。
- **AI 报告**区分 JD 明确要求和职责推断，区分直接证据和可迁移经历。建议分为「建议投递」「有条件投递」「暂不建议投递」，附最多 3 个投递前行动。AI 可能误读，务必对照原文。这里没有匹配分数或录用概率。
- **带走成果**。手动核对可下载分组 TXT。AI 报告可勾选行动、复制清单、下载 TXT 或通过浏览器打印为 PDF。勾选和手动核对进度仅在当前页保留，请在离开前导出。

## 运行网页版

需要 Node.js 24 和 npm。无需环境变量即可使用本地核对及示例报告。

```bash
git clone https://github.com/zjyyy613/jd-lens-app.git
cd jd-lens-app
npm ci
npm run dev
```

打开 [首页](http://localhost:3000) 或 [示例报告](http://localhost:3000/example)。启用 AI 时，在项目根目录的 `.env.local` 中设置 `DEEPSEEK_API_KEY` 并重启服务。不需要创建 Supabase 项目就能使用游客分析。

详细步骤见 [自部署、登录、数据与限流](docs/setup.md)。公开部署前，请先设置模型预算和访问控制。内置限流仅在单个运行实例内生效。

## 保护你的经历

尽量只贴与岗位有关的事实。网页版会提示部分常见的邮箱、中国大陆手机号和身份证号，允许在本机遮盖。检测可能漏掉姓名、地址、变形号码和其他敏感内容，请自行检查。

游客分析不写入应用历史。登录后 AI 分析默认尝试保存，可在提交前取消勾选。历史列表支持搜索、筛选和确认删除单条记录。导出不会附上完整的原始背景字段，报告和笔记仍可能包含个人信息。**请勿把真实简历、密钥或带身份信息的截图贴进 Issue。**

## 开发与反馈

项目使用 Next.js App Router、TypeScript 和 React。两种手动核对界面共用 [拆分与清单逻辑](lib/jd-lens/manual-review.ts)。AI 链路由 [提示词](lib/jd-lens/system-prompt.ts)、[结构约束](lib/jd-lens/analysis-schema.ts) 和 [输出校验](lib/jd-lens/validate-analysis.ts) 组成。验证失败时不会用示例冒充分析结果。

```bash
npm run check    # ESLint、类型检查、原生测试、生产构建
npm run offline  # 修改手动核对逻辑或离线模板后，重新生成 HTML
```

如果发现「优先」被错判成硬门槛，或一段经历被过度解读，请用一句虚构的 JD 和一段虚构背景[提交案例](https://github.com/zjyyy613/jd-lens-app/issues/new/choose)。[贡献指南](CONTRIBUTING.md) 说明了如何添加回归测试。欢迎把项目分享给正在求职的同学。

[MIT License](LICENSE)
