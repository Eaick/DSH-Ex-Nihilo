# 会话环境选择器

为每个会话管理 Python / Node.js / C / C++ / Java / 调试器 六类环境，并把选择写成提示词注入每个请求。新会话的默认开关与默认环境可以在插件配置页预设。

## 会话工作台

输入框工具行左侧的按钮显示所有**已启用**语言的当前环境（C 与 C++ 共用同一套工具链时合并显示）。点开后，浮层工作台盖在对话上方展开（随输入区域自适应，最宽 720px，不挤压输入框；点面板外或按 Esc 关闭，Esc 会把焦点还给按钮）：

- **顶栏**：去掉了装饰图标和英文 eyebrow，只保留大标题、会话状态说明，以及右侧两个玻璃胶囊按钮（重置 / 关闭）。
- **分段语言标签**：一排均衡分布的纯文字标签（Python / Node.js / C / C++ / Java / 调试器），放在半透明圆角槽里；选中项是带高光与细阴影的白色玻璃胶囊，被关闭的语言文字变淡。不显示额外图标。
- **环境工作台**：当前语言名旁只保留原始品牌小图标（无底板、无渐变方块），下方显示可用数量；右侧是独立的 iOS 风格蓝色开关（`role="switch"`），没有包住开关的描边药丸。被关闭时会出现一条透明度说明，提醒它不会进入按钮、提示词和 `DSH_*` 变量。
- **环境列表**：一个内嵌的磨砂玻璃分组，环境行是其中的透明圆角行：左侧单选圈、名称（自定义项带「自定义」小标签）和等宽可执行文件路径，点击即选中；当前项变成淡蓝液态玻璃胶囊，单选圈填充系统蓝并显示白点，不再显示「当前」文字徽标，也没有左侧色条。打开标签或切换选择时当前项会自动滚入列表及内容区视野。右侧删除按钮默认低透明度，悬停或聚焦变清晰、变红；删除自定义环境或隐藏自动检测项（不动磁盘）。
- **恢复隐藏项**：有隐藏项时显示 `恢复 N 项`。
- **添加环境**：内容区底部是「添加自定义环境」表单——半透明圆角输入框，配一枚带高光与蓝色投影的渐变胶囊按钮；回车或点「添加」即加入并在本会话选中，提交成功才清空输入框，失败时保留内容并显示 Host 返回的错误。
- **操作反馈**：所有操作等待 Host 的 `/env` 命令结果；执行中禁用控件，出错就在面板内显示错误提示，不静默吞掉。

视觉走 **Liquid Glass / Apple 风**：面板主体是高透明度磨砂玻璃（白色底仅保留约 50% → 24% 的透明渐变，并混入 3–7% 挑染色，`backdrop-filter: blur(28px) saturate(210%) brightness(1.07)`），背后的对话文字会被模糊并透出来；顶部叠加白色高光、右上挑染光晕、左下与右下的同色系折射，外沿再用 `conic-gradient` + `mask` 画一圈高光与挑染色交替的玻璃边，并配合柔和分层投影。不使用任何装饰性插画或自造大图标。强调色默认是宿主系统海蓝 `#4176e6`，并可通过 `tintColor` 自由替换；面板通过内联 CSS 变量 `--ep-tint` 把配置传入 `--ep-accent`，因此玻璃底色、光晕、选中胶囊、开关、分段控件高亮、表单焦点与强调按钮会一起变化。文字采用系统字体栈（SF Pro / Segoe UI Variable / 苹方 / 微软雅黑），所有界面底色仍由宿主主题 token 混合得到。输入框、列表分组、选中行、分段控件选中胶囊也都使用半透明玻璃底与嵌套 `backdrop-filter`，保证在透明面板上仍有层次和可读性。面板宽度取输入编辑区宽度的 72%，限制在 304–720px；高度按输入框上方到顶部安全区（或聊天裁剪容器顶部）的可用空间动态计算，头部、语言标签与底部提示固定，环境列表和添加表单在内容区内部滚动，面板每 250ms 及窗口缩放时重新测量，1080p 下不会再把标题顶出可视区。窄屏（≤560px）语言条可横向滚动并压缩内边距，矮窗（≤680px）自动收紧头部、标签与底部留白。

## 插件配置页：新会话默认值

注册在 **插件 → 会话环境选择器** 的详情页中（`plugins.bundle.config`，key 为 `dshen-env-picker`）。Host 使用 `@deepseek-ai/schemastery` 导出带 `.volatile()` 字段的 `Config`，因此 DSH 的 `configForms` 能读取并原子写入当前 profile 的插件配置。

插件配置页刻意保持**简单、克制的原生表单排布**，不套用会话工作台的液态玻璃视觉，也没有装饰图标、编号栏目或大卡片：

- **默认开启**：在「默认开启」小节里用三列平铺的六项小开关（品牌小图标 + 语言名 + 小滑钮）控制新会话默认启用哪些语言；全关也合法，此时新会话不注入任何环境。
- **挑染颜色**：七枚预设色块（海蓝 / 天青 / 青绿 / 翠绿 / 琥珀 / 绯红 / 鸢尾紫）加一个原生颜色输入框，标题右侧显示当前颜色名与十六进制值；点击后只改本地暂存，表单里的开关和强调按钮立即以新颜色预览。
- **默认环境**：在「默认环境」小节里纵向排列六行，每行是语言图标、名称/路径和右侧下拉选择，无卡片底纹与阴影。第一项是「自动 · 首个可用环境」，其后列出 Host 自动检测到的真实环境，并显示当前生效的可执行文件路径。配置的环境找不到时显示警告并提供「改用自动选择」，实际选择回退到首个可用环境。关闭某语言的默认开启后仍可预先为它选好默认环境。
- **保存 / 撤销**：修改先暂存在本地，底部左侧显示「有未保存的修改」；「保存默认值」把所有改动作为一次带 revision 的 `configForms.mutate` 提交，冲突或失败不会覆盖服务器上的新值；保存成功显示成功状态并清空暂存。表单以细分隔线、透明底、轻量开关和普通边框按钮呈现，与宿主其它设置区域一致。
- 可用环境目录由 Host 的只读路由 `GET /api/dsh-env-picker/catalog` 提供（与 `envPicker` 会话投影使用同一份检测结果）；该路由挂在 DSH 的共享 API 通道上，因此只对通过认证的页面开放。

### 配置字段

| 字段 | 默认值 | 含义 |
|---|---|---|
| `defaultEnabled` | 六类语言全开 | 新会话默认启用的语言，可选 `python` / `node` / `c` / `cpp` / `java` / `gdb` |
| `defaultPython` | `''` | Python 新会话默认选项的 id；`''` 表示第一个可用环境 |
| `defaultNode` | `''` | Node.js 默认选项 id |
| `defaultC` | `''` | C 默认选项 id |
| `defaultCpp` | `''` | C++ 默认选项 id |
| `defaultJava` | `''` | Java 默认选项 id |
| `defaultGdb` | `''` | 调试器默认选项 id |
| `tintColor` | `'#4176e6'` | 会话面板的挑染色；接受 3 或 6 位十六进制并规范化为小写 6 位，无效值回退到默认海蓝 |
| `python` / `node` / `c` / `cpp` / `java` / `gdb` | `[]` | 原有的配置预置环境数组（`{ id, label, path, home?, detail? }`），仍是普通字段 |
| `promptOrder` | `1500` | 提示词节顺序，仍是普通字段 |

默认选项解析不区分大小写，可匹配 id、名称或路径；找不到时回退到该语言首个可用环境。默认字段和 `tintColor` 都是 volatile 的：配置页保存后 Host 触发 `loader/volatile-update`，插件不重启，只重新读取默认值和挑染色。随后新的提示词请求、shell 变量解析，以及客户端刷新后的会话投影（`view.tintColor`）都会使用新值；只读目录路由同样返回当前 `tintColor`。

## 会话内命令

所有会话内改动仍通过已有的 `command/run` 记录 `/env` 写入会话日志，不新增事件类型：

```
/env                    查看当前状态
/env python D2          切换
/env add python "我的环境" D:\Python311\python.exe
/env remove python base 删除自定义项 / 隐藏检测项
/env show all python    恢复隐藏项
/env enable|disable java
/env reset              回到插件默认值（保留自定义项，恢复隐藏检测项）
```

`/env reset` 清空本会话的开关与默认选项覆盖，保留自定义环境；之后会话跟随当前插件默认值。

## 注入的提示词

只包含**已启用**的语言（以当前有效选择渲染）：

```markdown
## 指定运行环境
我指定你在 Python 环境：myenv（…\python.exe），Node.js 环境：系统 PATH（PATH 中的 node），
C 环境：GCC（…\gcc.exe），C++ 环境：…（…\g++.exe），
Java 环境：JDK 21（…\java.exe），调试器 环境：GDB 17（…\gdb.exe）。

- Python：使用 `& "...\python.exe" ...`（也可用 `conda run -n myenv python ...`），不要调用 PATH 上的其它 python。
- Node.js：使用 `node ...`。
- C：编译用 `& "...\gcc.exe" ...`；编译前把该 bin 目录放到 PATH 前面。
- C++：编译用 `& "...\g++.exe" ...`；编译前把该 bin 目录放到 PATH 前面。
- Java：`& "...\javac.exe"` 编译，`& "...\java.exe"` 运行；JAVA_HOME 设为 `C:\Java\jdk-21`。
- 调试器：使用 `& "...\gdb.exe"`（gdb）。
```

同时每次 shell 调用只带已启用语言的 `DSH_PYTHON` / `DSH_NODE` / `DSH_CC` / `DSH_CXX` / `DSH_GDB` / `DSH_JAVA` / `DSH_JAVA_HOME`。

## 环境来源（自动检测）

1. **Python**：config 预置项、`conda env list --json` 探测到的环境（直接指向各环境的 `python.exe`）、系统 PATH、`~/.dsh/dsh-runtimes` 自带 Python；
2. **Node.js**：config 预置项、系统 PATH、`~/.dsh/dsh-runtimes` 自带 Node；
3. **C / C++**：config 预置项、PATH 上的 `gcc`、常见目录（`C:\msys64\{mingw64,ucrt64,clang64}\bin`、`C:\mingw64\bin`、`C:\MinGW\bin`、`C:\Program Files\LLVM\bin`）；C 行指向 `gcc.exe`，C++ 行指向同目录的 `g++.exe`；
4. **调试器**：config 预置项、PATH 上的 `gdb`、常见目录里的 `gdb.exe`；
5. **Java**：config 预置项、`JAVA_HOME`、PATH 上 `java` 所在 JDK、扫描 `C:\Program Files\{Java,Eclipse Adoptium,Microsoft,Zulu,BellSoft,Amazon Corretto,AdoptOpenJDK}`，版本读 JDK 的 `release` 文件。

config 仍可用 `python` / `node` / `c` / `cpp` / `java` / `gdb` 数组预置环境（元素形如 `{ id, label, path, home, detail }`）。

## 状态与持久化

投影 `envPicker` 的 `stateVersion` 为 3。会话投影状态只保存**相对插件默认值的稀疏覆盖**（`current` / `enabled` 里只出现本会话显式改过的项）以及 `custom` / `hidden`。因此：

- 新建会话从空覆盖开始，读取时实时套用当前插件默认值；
- 配置页保存默认值后，不需要把改动写进所有会话日志，未覆盖的会话立即跟随；已有会话的显式切换/开关仍是覆盖，直到 `/env reset`；
- 投影 view 每次读取当前默认值与挑染色，Host 端提示词与 `shellEnv` 每次请求也读取当前默认值；客户端在配置表单变化或重新挂载时调用 `sessions.refreshProjections` 拉取新视图，触发按钮与面板的 `--ep-tint` 随投影更新；
- 旧版本（stateVersion 2）的缓存检查点会失效，从会话日志按新语义重放 `/env` 命令；自定义项与隐藏项按原记录继续存在。

## 已知限制

- 只影响 agent 的 shell 调用与提示词；集成终端的 shell、`workflow` 的 JS 沙箱不跟随。
- 子会话（subagent）使用插件默认环境，不继承父会话的选择。
- 自定义环境保存在当前会话；新会话需要重新添加（或写进 config 的对应语言数组）。
- 默认环境下拉和可用环境列表来自插件启动时的自动检测；新装运行时或修改 config 的预置数组后需要重载插件。
- C/C++ 只探测 GCC/MinGW/LLVM 命令行工具链，不含 Visual Studio 的 `cl.exe`（需要 vcvars）。
- 配置页需要 DSH 的 `configForms` 与 `plugins.bundle.config` 能力，当前在 DSH 0.3.0-rc.4 上验证。
