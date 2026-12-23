# tenon-design

Tenon 各端共用的设计 token。`tokens/*.json`（DTCG 格式）是唯一来源，`build.mjs` 用 Style Dictionary 从它生成各端的文件：

| 格式 | 内容 | 使用方 |
| --- | --- | --- |
| `css` | 全部 token 的 CSS 变量，含浅色和深色 | `desktop/src/renderer/styles/tokens.gen.css` |
| `theme` | 桌面端主题文件可以覆盖的 token 和默认值 | `desktop/src/shared/theme-tokens.gen.ts` |
| `dart` | 浅色、深色的语义颜色，以及圆角 | `mobile/lib/ui/tokens.gen.dart` |

生成物提交在使用方的仓库里，这里不存。各端构建和打包只用自己仓库里的文件，不需要检出本仓库；重新生成或检查是否过期时才需要。

## 目录

| 路径 | 内容 |
| --- | --- |
| `tokens/primitive.json` | 第一层 primitive：色板、圆角、动画时长、字体 |
| `tokens/semantic.light.json`、`tokens/semantic.dark.json` | 第二层 semantic：按用途命名的颜色，引用色板。两份的名字要一致 |
| `build.mjs` | 生成脚本 |

颜色写 `#rrggbb` 或 `#rrggbbaa`，圆角写 `px`。

## 改 token

需要 Node 24 和 pnpm 12，本仓库检出为 `design/`，与 `desktop/`、`mobile/` 并排，首次先运行 `pnpm install`。

1. 改 `tokens/*.json`，在本仓库提交。
2. 在 `desktop/` 运行 `pnpm gen`，提交生成物。
3. 在 `mobile/` 运行 `node ../design/build.mjs dart=lib/ui/tokens.gen.dart`，提交生成物。手机端要用新增的颜色时，再到 `lib/ui/theme.dart` 的 `TenonColors` 里接上。

命令末尾加 `--check` 只比较不写文件，生成物过期时退出码为 1。桌面端对应 `pnpm gen:check`。
