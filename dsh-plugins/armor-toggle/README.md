# 破甲开关（armor-toggle）

给 dsh-go 手机 App 原生界面用的「破甲开关」插件：输入框上方一条状态 + 一个面板，直接读写
`$DSH_HOME/enhance/state.json` 里的 `enabled`，控制 `@wufeng0105/dsh-enhance` 的内容边界注入开关。

## 功能

- `composer.strip`：输入框上方一行状态（`破甲 开` / `破甲 关`），点它打开面板，每 15 秒刷新。
- `panels` → `armor-panel`：
  - 注入状态指标（开 / 关）
  - 当前总开关、内容边界开关、越界审批、边界文本大小
  - `content-scope.txt` 前 160 字预览
  - 「开 / 关」按钮（写回 `state.json` 的 `enabled`，带 toast）
  - 「刷新」按钮
- 中英文两套文案；改完下一条消息生效，不用重启引擎。

它只管总开关；破甲词正文、审批策略、品牌人设去 Web GUI 的「设置 → 增强」里改。

## 依赖

- 已安装 `@wufeng0105/dsh-enhance`（读写它的 `state.json` 与 `content-scope.txt`）。
- 主机带 dsh-go 原生桥（`ctx.dshGo`）；没有桥时不报错，只是不出现界面。

## 安装

### 方式 A：允许安装本地插件的 DSH 主机（电脑 / 桌面版 dsh-go）

```sh
dsh plugin --profile web add "<本目录的绝对路径>"
```

装完重启引擎（或让 HMR 重载）。卸载：

```sh
dsh plugin --profile web remove local-armor-toggle
```

### 方式 B：iPhone 本机引擎（插件管理器拒绝本地包时）

iPhone 本机的插件管理器只接受 HTTPS npm registry 的纯 JS 包，本地目录 / tgz 会报
`OHOS_PLUGIN_UNSUPPORTED`。这时可以把本插件挂进已安装的 `@wufeng0105/dsh-enhance` 里，
不经过插件管理器。步骤见 [EMBED.md](EMBED.md)。

## 文件

- `package.json` — 插件清单，含 `dsh.bundle.patch` 与 `dshGo` 贡献声明
- `cordis.patch.yml` — 向 profile 插入的 loader 行
- `lib/index.js` — 插件本体（状态条、面板、读写 enhance 的 state.json）
- `test-load.mjs` — 无界面的 mock 测试，`node test-load.mjs`
- `pack.mjs` — 打成 npm 风格 tgz（可选）

## 说明

- 面板里的「开 / 关」只改 `enabled`；`contentScope`、`approval`、`identity` 保持原样。
- 依赖 enhance 的 `state.json` 字段约定（version 4）。
