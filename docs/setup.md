# 自部署与数据说明

[返回首页](../README.md)

从本地核对开始。Node.js 24 下运行 `npm ci`、`npm run dev`，打开 `http://localhost:3000`。首次启动不需要密钥。纯离线用户可单独[下载 HTML](https://github.com/zjyyy613/jd-lens-app/releases/download/v0.2.2/JD-Lens.html)，用浏览器打开即可。

## 按需要启用服务

在根目录创建 `.env.local`，参考 [.env.example](../.env.example)。已有配置请按需合并，勿覆盖。不要提交实际配置。

| 变量 | 设置方式 |
| --- | --- |
| `DEEPSEEK_API_KEY` | 可选。仅放在服务端。缺少时首页仍提供本地核对和示例 |
| `NEXT_PUBLIC_SUPABASE_URL` | 可选。用于登录和历史的 Supabase 项目 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 与上一项一起使用。只能使用 publishable key，切勿填写 secret 或 service-role key |
| `ANALYZE_TRUSTED_IP_HEADER` | 默认留空。仅在自托管代理可信且源站禁止绕过时配置，例如 `X-Real-IP` |

修改配置后重启开发服务。生产环境用 `npm run build`、`npm start` 启动，公开环境变量变更后需要重新构建。首页按请求检查服务端是否启用模型，只传递开关给客户端。

## 模型和网络

`POST /api/analyze` 接受 `application/json`，字段为 `jd` 和 `background`。去除两端空白后分别限制 15,000 和 10,000 个 UTF-16 码元，请求体上限 160 KiB。手动核对不调用该接口。

服务器调用 [DeepSeek Responses API](https://api-docs.deepseek.com/api/create-response/)，模型标识为 `deepseek-flash`。非流式，输出预算 8192 tokens，上游超时 120 秒，无自动重试。部署平台与反向代理应留出额外响应处理时间。取消请求会尝试中断上游，已经开始的处理可能仍计费。

服务端检查响应状态、JSON 结构、证据、门槛与关联引用。生成和保存新报告时会在原始 JD 中查找每条引文，允许部分空白、标点和全半角差异。若原文缺失或结构不合规，分析接口返回 502，可继续本地核对。模型请求超时返回 504。旧历史报告仍按原结构读取。引文可查不代表推断正确，个人经历的真实性也需要自行核实。不要记录输入正文、认证令牌或完整模型响应。应用的隐私提示不能代替对模型供应商、托管环境和日志设置的审核。

## 登录与历史（可选）

1. 在自己的新 Supabase 项目中执行一次 [迁移](../supabase/migrations/202609170001_create_analysis_history.sql)。已有同名表时先检查结构、授权和行级安全策略。迁移使用用户 ID 限制查询、插入、删除，不允许匿名访问或更新快照。
2. 在 Supabase Auth 里启用所需登录方式。配置 Google 时，把 Supabase 的 `/auth/v1/callback` 地址填写到 Google OAuth 的回调列表，客户端密钥仅存入 Supabase。使用邮箱验证码时，另行配置验证码邮件模板和投递服务，页面接受 6 位数字。
3. Supabase Site URL 填应用地址。Redirect URLs 加入明确的应用回调，如 `http://localhost:3000/auth/callback`。生产环境使用自己的 HTTPS 地址。始终使用同一主机名，避免混用 localhost 和 127.0.0.1。若反向代理改写域名，请确认应用看到正确的公开 origin。
4. 登录后可在分析前关闭历史保存。开启时，服务器校验当前用户与发起账号，再尝试保存原始输入和完整报告。保存失败会提示下载，不会自动重试。历史搜索仅过滤已加载的摘要，删除会同时移除该条输入及报告，不能从应用内撤销。
5. 正式开放前，用两个独立的测试账号和虚构内容验证保存、查看、退出、账号切换与删除。验证数据权限时请使用隔离项目。认证、邮件送达和真实模型调用不属于离线测试。

## 对外部署前

- 访客也能调用模型。每个热实例采用 60 秒滑动窗口，最多 30 次分析、8 次并发。可获得可信 IP 时，该 IP 另限每分钟 6 次、并发 2 次。同一校园或公司出口可能共用额度。超限返回 `429` 和 `Retry-After`，请等待再试。
- 实例间不共享计数，重启会清空计数。请在供应商侧设置预算，在网关按需增加统一配额、身份校验或访问限制。不要把单实例限流当作账单上限。
- Vercel 环境使用 [平台请求头](https://vercel.com/docs/headers/request-headers) 中的 `x-vercel-forwarded-for`。自托管只有在可信反向代理覆盖该头为单个真实客户端 IP，且客户端不能直达源站时才填写可信请求头变量。否则保留空值，仅启用实例限制。
- HTTPS 有助于浏览器剪贴板正常工作。复制失败可以手动选取文字或下载 TXT。修改输入、刷新、离开和切换账号前请先导出重要内容。
