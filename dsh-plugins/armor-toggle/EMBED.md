# 把破甲开关塞进已装的 @wufeng0105/dsh-enhance（iPhone 用）

iPhone 本机引擎的插件管理器只收 HTTPS npm registry 的纯 JS 包，本地目录 / tgz 会报
`OHOS_PLUGIN_UNSUPPORTED`。绕开安装的办法是直接改已经装好的 enhance 包：

## 1. 找到 enhance 包目录

通常在本机 profile 的 `node_modules` 下：

```text
$DSH_HOME/profiles/web/node_modules/@wufeng0105/dsh-enhance/
```

iPhone 上 App 的安装流程会把它放在按代存放的目录里，例如：

```text
$DSH_HOME/profiles/web/.plugin-manager/ohos/generations/<generation>/package-0/node_modules/@wufeng0105/dsh-enhance/
```

## 2. 放进模块

把本目录的 `lib/index.js` 复制为：

```text
<enhance 包目录>/armor-native/index.js
```

## 3. 给 enhance 的 package.json 加 dshGo 声明

在 `package.json` 顶层加上（和 `dsh` 字段并列）：

```json
"dshGo": {
  "v": 1,
  "title": { "zh": "破甲开关", "en": "Armor switch" },
  "icon": "star",
  "contributes": {
    "composer.strip": [
      { "id": "armor-strip", "icon": "star", "panel": "armor-panel" }
    ],
    "panels": [
      {
        "id": "armor-panel",
        "title": { "zh": "破甲开关", "en": "Armor switch" },
        "icon": "star",
        "placement": ["session.tab", "features", "plugin"]
      }
    ]
  }
}
```

`files` 数组里可加 `"armor-native"`（只是打包用，已装好的目录不影响）。

## 4. 给 enhance 的 cordis.patch.yml 加一行

在 `- insert:` 的列表里加上：

```yaml
    - id: armor-native
      name: './armor-native/index.js'
```

## 5. 生效

让它重载即可：重启引擎，或在能调 `plugin_manager` 的地方把 `include:enhance-scope`
设成 `enabled: true` 触发热重载。随后 dsh-go 原生界面会读 enhance 的 `dshGo` 声明，
出现状态条和面板。

## 注意

- 改的是 enhance 已安装的文件；**更新或重装 enhance 会被覆盖**，需要重新塞一遍。
- 改动前先备份 enhance 的 `package.json` 与 `cordis.patch.yml`；撤销时删掉 `armor-native/`
  并把这两处改回去。
- 需要主机有 dsh-go 原生桥（`ctx.dshGo`），桥不存在时只是不显示界面，不影响 enhance。
