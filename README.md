# tenon-design

Tenon 各端共用的界面规范、设计 token 和 Domo 头像。做界面前先读[界面规范](SPEC.md)。`tokens/*.json`（DTCG 格式）是唯一来源，`build.mjs` 用 Style Dictionary 从它生成各端的文件：

| 格式 | 内容 | 使用方 |
| --- | --- | --- |
| `css` | 全部 token 的 CSS 变量，含浅色、深色和三档字号，主题是默认的晴空 | `desktop/src/renderer/styles/tokens.gen.css` |
| `theme` | 主题文件可以改的 token 和默认值、主题改不了的 token、深蓝底调、内置主题 | `desktop/src/shared/theme-tokens.gen.ts` |
| `dart` | 浅色、深色、深蓝三套颜色，内置主题，手机的字号和尺寸，圆角、间距、阴影和头像渐变 | `mobile/lib/ui/tokens.gen.dart` |
| `domo` | 原样复制 `domo/` 里的头像和清单 | `desktop/`、`mobile/` 各自的头像素材目录 |

生成物提交在使用方的仓库里，这里不存。各端构建和打包只用自己仓库里的文件，不需要检出本仓库；重新生成或检查是否过期时才需要。

## 目录

| 路径 | 内容 |
| --- | --- |
| `SPEC.md` | 界面规范：这些 token 怎么用 |
| `tokens/primitive.json` | 不随深浅变的：字号、尺寸、间距、圆角、工具图标色、头像渐变、动画时长、字体 |
| `tokens/semantic.light.json`、`tokens/semantic.dark.json` | 随深浅变的：按用途命名的颜色和阴影。两份的名字要一致 |
| `tokens/semantic.navy.json` | 深蓝底调，只写和深色不同的值 |
| `tokens/themes.json` | 内置主题，写法和主题文件一样。`sky` 是默认，`navy` 只写和 `dark` 不同的值 |
| `domo/` | Domo 的内置头像，说明见下文 |
| `build.mjs` | 生成脚本 |

颜色写 `#rrggbb` 或 `#rrggbbaa`，尺寸写 `px`。字号和尺寸分桌面（`desktop`）和手机（`phone`），各有小、标准、大三档。

## 改 token

需要 Node 24 和 pnpm 12，本仓库检出为 `design/`，与 `desktop/`、`mobile/` 并排，首次先运行 `pnpm install`。

1. 改 `tokens/*.json`，在本仓库提交。
2. 在 `desktop/` 运行 `pnpm gen`，提交生成物。
3. 在 `mobile/` 运行 `node ../design/build.mjs dart=lib/ui/tokens.gen.dart`，提交生成物。手机端要用新增的颜色时，再到 `lib/ui/theme.dart` 的 `TenonColors` 里接上。

命令末尾加 `--check` 只比较不写文件，生成物过期时退出码为 1。桌面端对应 `pnpm gen:check`。

## Domo 头像

`domo/<类别>/<名字>/<图层>.webp`，`geo` 是几何，`wood` 是木头，各 12 个。图层都是 256×256 的透明图，铺满同一个正方形，按下表从下到上叠放。底色和圆角由各端绘制，不跟着动。

| 状态 | 图层 | 动作 |
| --- | --- | --- |
| 闲置 | `body`、`idle` | 静止 |
| 工作中 | `body`、`working-eyes`、`working-pupils` | 身体按类别的 `work`，瞳孔按 `scan`，共用 `workMs` |
| 需要你处理 | `body`、`needs` | 身体按类别的 `needs`，眼睛按 `blink`，共用 `needsMs` |
| 出错 | `body`、`error` | 进入时按 `shake` 动一次，时长 `errorMs` |

`domo/manifest.json` 记录名字、底色和动作。`backgrounds` 是可选的底色，每个形象的 `background` 是默认用哪一个。形象和底色的名字存进用户数据，发布后不能改。坐标和位移都是整张图边长的比例，左上角为原点。

- `work`、`needs`、`shake` 的每一项依次是进度、Y 位移、顺时针角度、X 缩放、Y 缩放，以 `pivot` 为中心，先缩放、再旋转、再平移。`needs` 里向上（负数）的位移要乘该形象的 `jumpScale`。
- `scan` 的每一项是进度和行程，位移为行程乘 `pupilRange.x` 的下限。
- `blink` 的每一项是进度和 `needs` 图层的 Y 缩放，以 `eyes.center` 为中心。
- 相邻两项之间按 `curve`（三次贝塞尔）插值。
- 几个头像同时显示时错开相位。系统设置减少动态效果时全部静止。

改了 `domo/` 后，在各端运行带 `domo=<目录>` 的生成命令，提交复制的文件。
