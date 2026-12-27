# DSH Ex Nihilo

**DSHEN** — DeepSeek Harness（[DSH](https://github.com/deepseek-ai/deepseek-harness)）的插件合集，从零逐件打造（*ex nihilo*）。

| 插件 | 做什么 | 说明 |
|---|---|---|
| **dshen-edit-resend** | 修改已发送的用户消息并从该消息之前分叉重发，原会话完整保留 | [说明](packages/dsh-edit-resend) |
| **dshen-env-picker** | 按会话选 Python / Node.js / C / C++ / Java / GDB 并写进提示词；浮层工作台管理会话选择，插件详情页可预设新会话默认开关与默认环境 | [说明](packages/dsh-env-picker) |
| **dshen-rewind** | 每一轮改文件前先留快照（`/rewind`）；归档的会话进回收站，可还原或彻底删除 | [说明](packages/dsh-rewind) |
| **dshen** | 套件：把上面这些打成一包（需先在仓库里 `pnpm install`，未对外发布） | [说明](packages/dshen) |

## 安装

目前没有发布到任何包管理器，只能**下载仓库后从本地目录装**。三个插件与套件需要 DSH `0.4.0-rc.1` 及以上。

1. 下载仓库：页面右上 **Code → Download ZIP**，或者 `git clone https://github.com/Eaick/DSH-Ex-Nihilo.git`
2. 解压到任意位置（路径里最好别有空格）
3. 在仓库根目录执行 `pnpm install`（环境选择器依赖 `@deepseek-ai/schemastery`，链接安装不会自动安装工作区依赖）；
4. 打开 DSH：**插件 → 添加插件**，填入插件目录的绝对路径：
   - 编辑并重发：`<解压目录>\packages\dsh-edit-resend`
   - 环境选择器：`<解压目录>\packages\dsh-env-picker`
   - 回收站 / 回滚：`<解压目录>\packages\dsh-rewind`
5. 刷新一次页面

装好后的样子：

- 已发送的用户消息旁多出铅笔按钮「编辑并重发」；
- 输入框工具行左侧多出环境按钮，显示当前启用的环境；在「插件 → 会话环境选择器」可以配置新会话默认值；
- 侧边栏 Plugins / Schedules 旁多出「回收站」，助手消息的工具调用下方多出回滚菜单。

不想点界面也可以对 agent 说：`install_bundle`，`target` 填这些目录的绝对路径。

## 兼容性

- DSH：版本不匹配时安装会被拒绝，而不是装上后崩溃（`dshen-edit-resend`、`dshen-env-picker`、`dshen-rewind` 与 `dshen` 均为 `^0.4.0-rc.1`）。本版本适配 DSH 0.4 的 `remote:commands` 服务键与工作区 v3 默认环境 API。
- 平台：Web 客户端（`platform: web`）。
- 无需构建：`client.js` 是浏览器可直接加载的模块。

## 许可

[MIT](LICENSE)。这些插件基于 DSH 的公开插件 API 实现，与 DeepSeek 官方无隶属关系。

---

维护者：开发、测试、改包名的注意事项见 [CONTRIBUTING.md](CONTRIBUTING.md)。
