# dshen-env-picker

会话级运行环境选择器（DeepSeek Harness 插件）。为本会话选择 Python / Node.js / C / C++ / Java / GDB 环境，选择写进系统提示词，模型就知道该用哪个解释器、编译器和调试器。也可以直接在「插件 → 会话环境选择器」里预设新会话的默认开关和默认环境。

## 功能

- **输入框工具行的环境按钮**显示所有默认启用语言的当前环境（C 与 C++ 共用工具链时合并显示）；在已有对话里点开是在输入框上方的浮层工作台，不挤压输入框。
- **新对话玻璃遮罩**：新点击「新对话」不会自动弹出任何选择界面；只有在尚无消息的新对话中点击输入框左下角的环境按钮时，才会在中间对话区域铺开一层液态玻璃遮罩（不遮住左侧会话列表与右侧边栏），居中显示环境选择工作台。选好环境后点「进入对话」或右上角关闭即可开始输入；「进入对话」只关闭遮罩，不会发送消息。已有对话保持原来的浮层交互。
- **液态玻璃工作台**：顶部是苹果风分段标签，切换 Python / Node.js / C / C++ / Java / 调试器；下方用高透明磨砂玻璃分组列表管理环境、独立开关和自定义环境，选中的环境以挑染色的液态胶囊高亮并自动滚入视野。
- **新会话默认配置**（插件页）：在「插件 → 会话环境选择器」详情页用简洁的原生表单配置默认开启哪些语言、每类语言默认选哪个环境。保存后新会话生效；会话里使用 `/env reset` 也会回到这些默认值。已有会话里的显式开关、选择、自定义项和隐藏项不会被覆盖。
- **面板挑染**：插件配置页提供「挑染颜色」，默认是海蓝 `#4176e6`，可一键切换天青/青绿/翠绿/琥珀/绯红/鸢尾紫，或打开原生取色器自由选择任意颜色。它驱动会话面板的玻璃光晕、选中态、开关、标签高亮与强调按钮，保存后已打开的面板自动更新。
- **自动检测**：conda 环境、PATH、DSH 自带运行时；MinGW/LLVM 的 gcc/g++/gdb；`JAVA_HOME` 与常见 JDK 目录。
- **手动增删**：名称 + 可执行文件路径即可添加；删除按钮会删除自定义项或隐藏自动检测项（不动磁盘），可一键恢复。
- **按语言开关**：关闭某语言后，它不进输入框按钮、不进提示词、也不注入 `DSH_*` 变量。
- **会话日志仍是唯一事实来源**：会话内的切换、开关、自定义项与隐藏项都通过既有 `/env` 命令写进会话日志；插件默认值保存在当前 profile 的插件配置中，并通过 DSH 的插件配置界面编辑。

## 安装

1. 下载或克隆仓库，并在仓库根目录执行 `pnpm install`（环境选择器依赖 `@deepseek-ai/schemastery`，链接安装不会自动安装工作区依赖）；
2. 打开 DSH 的 **插件 → 添加插件**，填入 `packages/dsh-env-picker` 的绝对路径；
3. 按页面提示刷新一次页面；输入框工具行左侧出现环境按钮。点开侧栏的 **插件 → 会话环境选择器** 可以配置新会话默认值。

需要 DSH `0.3.0-rc.4` 及以上。

## 配置新会话默认值

插件配置页位于 **插件 → 会话环境选择器** 的详情页：

- **默认开启**：六个开关分别控制 Python / Node.js / C / C++ / Java / 调试器在新会话里是否启用。
- **挑染颜色**：点预设色块或「自定义」取色器选择任意颜色；未保存时表单里的开关与强调色会即时预览。
- **默认环境**：为每类语言从自动检测到的环境里选默认值，或保留「自动 · 首个可用环境」。默认环境暂不可用时会提示并回退到首个可用环境。
- 所有修改先暂存，点击 **保存默认值** 才通过配置界面一次性原子写入；点 **撤销** 丢弃未保存修改。

等价的 `cordis.patch.yml` 配置：

```yaml
- id: env-picker
  name: dshen-env-picker
  config:
    defaultEnabled: [python, node]     # 默认开启的语言；省略表示全部开启
    defaultPython: myenv               # 环境 id / 名称；留空表示首个可用环境
    defaultNode: ''
    defaultC: ''
    defaultCpp: ''
    defaultJava: ''
    defaultGdb: ''
    tintColor: '#4176e6'               # 会话面板的挑染色（6 位十六进制，默认海蓝）
```

- `defaultEnabled` 可选值：`python`、`node`、`c`、`cpp`、`java`、`gdb`。写 `[]` 表示新会话默认全部关闭。
- `defaultPython` / `defaultNode` / `defaultC` / `defaultCpp` / `defaultJava` / `defaultGdb`：对应语言默认选中的环境 id（如 `myenv`、`base`、`path`）；留空或找不到时回退到首个可用环境。
- `tintColor`：会话面板的挑染色，6 位十六进制颜色，默认 `#4176e6`（也可写 3 位缩写，Host 会规范化为 6 位；无效值回退到默认海蓝）。
- 仍兼容原有的 `python` / `node` / `c` / `cpp` / `java` / `gdb` 预置环境数组和 `promptOrder`。

默认值与挑染色变更即时生效：没有显式覆盖的会话会随默认值更新；已手动切换或开关的语言保持会话选择，直到执行 `/env reset`。

## 命令

```
/env                              查看当前状态
/env python D2                    切换
/env add python "我的环境" D:\Python311\python.exe
/env remove python base           删除自定义项 / 隐藏检测项
/env show all python              恢复隐藏项
/env enable|disable java          开关某种语言
/env reset                        恢复插件默认值（保留自定义项，恢复被隐藏的检测项）
```

## 注入的提示词

```markdown
## 指定运行环境
我指定你在 Python 环境：myenv（D:\Python311\python.exe），Node.js 环境：系统 PATH（PATH 中的 node），
C 环境：GCC（…\gcc.exe），C++ 环境：…（…\g++.exe），Java 环境：JDK 21（…\java.exe），
调试器 环境：GDB 17（…\gdb.exe）。

- Python：使用 `& "...\python.exe" ...`（也可用 `conda run -n myenv python ...`），不要调用 PATH 上的其它 python。
- C：编译用 `& "...\gcc.exe" ...`；编译前把该 bin 目录放到 PATH 前面。
- …
```

同时每次 shell 调用只带已启用语言的 `DSH_PYTHON` / `DSH_NODE` / `DSH_CC` / `DSH_CXX` / `DSH_GDB` / `DSH_JAVA` / `DSH_JAVA_HOME`。

## 测试

```powershell
node packages/dsh-env-picker/test/smoke.mjs   # 纯 Host 逻辑与 Config schema
node packages/dsh-env-picker/test/apply.mjs   # Host 集成（目录探测、投影、/env、配置热更新、目录路由）
```

## 限制

- 只影响 agent 的 shell 调用与提示词；集成终端、`workflow` 的 JS 沙箱不跟随。
- 子会话使用插件默认环境，不继承父会话选择。
- 自定义环境仍保存在当前会话日志中；跨会话预置环境请在插件 config 的对应语言数组里填写。
- C/C++ 只探测 GCC/MinGW/LLVM 命令行工具链，不含 Visual Studio 的 `cl.exe`（需要 vcvars）。
- 默认环境列表来自插件启动时的自动检测；新安装或移除的运行时需要重载插件后才会出现在默认环境下拉框中。

更多细节见 [docs/DETAIL.md](docs/DETAIL.md)。

## 许可

[MIT](LICENSE)
