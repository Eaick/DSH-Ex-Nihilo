# dsh-art（DSH Art / Art Kit）

属于 DeepSeek Harness 自己的可交互网页作品（Artifact）插件：在对话正文里直接渲染富文章与交互卡片，自动归档到本地作品库，支持版本回滚、来源引用、图片/媒体内联与渲染诊断修复。

需要 DSH `0.4.0-rc.1` 及以上，Web 客户端；无构建步骤、无第三方 npm 依赖。

## 安装

本包尚未发布到包管理器，从仓库本地目录安装：

1. 下载或克隆 [DSH-Ex-Nihilo](https://github.com/Eaick/DSH-Ex-Nihilo) 后，在仓库根目录执行 `pnpm install`；
2. 打开 DSH：**插件 → 添加插件**，填本目录绝对路径（`<仓库>\packages\dsh-art`）；
3. 刷新一次页面。

也可以对 agent 说：`install_bundle`，`target` 填该目录的绝对路径。

## 你会看到什么

- **对话内联作品**：回复中的 ```` ```dsh-art ```` 代码块会渲染成富文章卡（支持流式生成完成后再挂载）；作品自动保存到 `~/.dsh/dsh-art/library/`。
- **左侧栏「Art 作品库」全局面板**：首页上方是「最近生成」，下方是「工作区（项目）文件夹」；点文件夹进入二级页，按会话查看该工作区的全部作品（列表/魔方两种排布可切换）。右侧栏引导页也有「Art 作品库」入口。
- **作品详情**：版本快照、历史版本预览、非破坏回滚、收藏、导出独立 HTML、一键全屏演示。
- **可交互**：按钮 `data-art-send="…"` 把指令发回当前会话；表单 `data-art-form`；点选段落回填输入框草稿；`ref` 引用卡自动跟随作品最新版本刷新。

## Art Kit（给模型与作者）

每个作品 iframe 自动注入 Art Kit 样式与运行时：

- **语义组件**：`art-hero / art-grid / art-card / art-kpi / art-callout / art-steps / art-flow / art-tabs / art-quiz / art-toc / art-table-wrap / art-figure / art-btn / art-sim` 等，模型优先用类名出稿，不必每次写裸 CSS。
- **自动加载库**：`data-art-math` 自动加载 KaTeX；`canvas[data-art-chart]` 自动加载 Chart.js；无需手写 `<script src>`。
- **内置互动实验台（零 JS）**：
  - `data-art-toy="plot"`：函数实验台，JSON 定义参数滑块、函数曲线与实时读数；
  - `data-art-toy="smooth"`：信号平滑实验台，自动生成 α 与噪声滑块，实时显示轨迹与抖动/残差/综合代价。
- **代码一键复制**：所有 `<pre>` 自动加「复制」按钮（经宿主剪贴板）。
- **渲染诊断修复**：捕获 JS 错误、空白页、横向溢出，显示诊断条；点击「让 Art 修复」把作品 id 与错误回传，Agent 读取原文修复后存新版本。
- **数据与图片来源**：要求先检索取证、正文引用 + 来源列表；优先真实数据图表/自绘 SVG，不凑无关网络图片；AI 生成图需标注“AI 生成示意”。
- **媒体内联**：`art_publish` 支持 `assets: {name: 本地图片路径 | https 图片URL}`，HTML 用 `{{asset:name}}` 占位；Host 校验类型与大小（≤1.5MB/张）并内联为 data URL，离线/导出可见。

详细的组件语法、五类场景配方（调查/教学/演示/可视化/仿真）、触发规则与限制见 [docs/DETAIL.md](docs/DETAIL.md)（插件详情页也直接展示该文档）。

## 工具与存储

- Agent 工具：`art_publish`（发布/更新并保存版本）、`art_get`（读取源码与元数据）、`art_list`（检索作品）。长作品先发布再在回复里用 ```` ```dsh-art ```` + `{"ref":"id"}` 引用展示。
- Host 路由：`/api/dsh-art/*`，注册在官方 `ctx.connection.fetch`（认证、桌面/Web 通用）；不依赖外部 Python 服务、反向代理或私有侧栏插件。
- 存储：`~/.dsh/dsh-art/library/<id>/`（`page.html` 展示版、`source.html` 占位符源码、`assets/` 原图、`versions/` 最多 30 个版本快照、`meta.json`）；移入回收站的作品在 `~/.dsh/dsh-art/trash/`。

## 已知限制

- 没有直接拖拽/所见即所得编辑，改稿通过对话 + 版本回滚；无云端分享/协作。
- 作品是静态快照：实时数据需重新检索并发布新版本；iframe 内脚本状态不持久化。
- 图表/公式依赖 `cdn.jsdelivr.net`（失败时尝试 `unpkg.com`）；完全离线时建议用内联 SVG / 纯 HTML。
- iframe 运行在 `sandbox="allow-scripts"`（无 `allow-same-origin`），无法读取宿主页面 Cookie/本地存储；外链点击由宿主打开。
- 内联卡片里的代码/空白/溢出诊断是基础层，没有自动截图比对级验收。
- 媒体生成依赖环境提供图像生成技能/工具；本插件只负责把生成好的图片校验并内联进作品。

## 许可

[MIT](LICENSE)。基于 DSH 公开插件 API 实现，与 DeepSeek 官方无隶属关系。
