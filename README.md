# OpenPulse · GitHub 开源趋势

公开浏览 GitHub 日／周／月榜，按语言筛选项目，查看仓库详情、最多五位贡献作者与原仓库链接。列表展示 Star 总量及增量、Fork 总量。无需账号登录。

## 本地运行

推荐 Node.js 24+。如访问 GitHub 需要系统代理，使用 `NODE_USE_ENV_PROXY=1` 让 Node 读取 HTTP(S)_PROXY。

```sh
npm ci
NODE_USE_ENV_PROXY=1 npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。生产验证使用 `npm run build` 和 `npm run start`。

## 项目解读

详情提供 README 节选和原文、版本、文档与示例入口。本地运行 Ollama 时还可点击「生成解读」：模型从公开资料整理用途、适用场景、上手方式和限制，输出带来源链接。

```sh
ollama pull qwen2.5:1.5b
```

本地服务使用 `127.0.0.1:11434`，默认模型为 `qwen2.5:1.5b`。可用 `OPENPULSE_AI_MODEL` 选择已安装的模型，设为空关闭 AI。Vercel 环境不调用本机模型，仍可浏览 README 与来源。可选的 `GITHUB_PUBLIC_TOKEN` 只用于读取公开仓库资料，请保留在服务端环境变量中。

## 数据与验证

首页使用 `/api/openpulse/*`，实时趋势失败时可显示带来源和日期的快照。Cloudflare Pages 的 `GET /api/trending?since=weekly` 复用同一套 GitHub Trending 抓取逻辑，按原顺序返回含 `repo`、`desc`、`lang`、`stars`、`forks`、`change`、`build_by` 的数组。`since` 支持 `daily`（默认）、`weekly` 和 `monthly`，可选 `lang` 筛选语言。旧接口无法标明快照时间，实时数据不可用时返回 503。

```sh
node --test tests/openpulse-data.test.mjs tests/openpulse-summary.test.mjs tests/trending-api.test.mjs
npm run build
# 在 cloudflare 目录运行 Wrangler，确保同时加载 functions/ 和静态导出目录
(cd cloudflare && wrangler pages dev ../out)
```

若有 Playwright，可在运行服务后验证浏览器交互：

```sh
OPENPULSE_TEST_ORIGIN=http://localhost:3000 \
OPENPULSE_PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
node --test tests/openpulse-ui.test.mjs
```
