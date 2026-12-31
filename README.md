# tenon-design

Tenon 各端共用的界面规范、设计 token、图标和 Domo 头像。做界面前先读[界面规范](SPEC.md)。`tokens/*.json`（DTCG 格式）和 `icons/` 是唯一来源，`build.mjs` 从它们生成各端的文件：

| 格式 | 内容 | 使用方 |
| --- | --- | --- |
| `css` | 全部 token 的 CSS 变量，含浅色、深色和三档字号，主题是默认的淡素净 | `desktop/src/renderer/styles/tokens.gen.css` |
| `artifact` | HTML 产物的默认样式 | 桌面和手机的产物沙箱 |
| `theme` | 随主题变的 token 和默认值、不随主题变的 token、内置主题的淡和浓 | `desktop/src/shared/theme-tokens.gen.ts` |
| `dart` | 浅色、深色两套颜色（淡的素净），内置主题的淡和浓，手机的字号和尺寸，圆角、间距、阴影和头像渐变 | `mobile/lib/ui/tokens.gen.dart` |
| `icons` | 线条图标的 React 组件 | `desktop/src/renderer/components/ui/icons.gen.tsx` |
| `icons-dart` | 线条图标的路径数据 | `mobile/` |
| `objects` | 原样复制 `icons/objects/` 里的彩色图标和清单 | `desktop/src/renderer/assets/objects/`、`mobile/` 的素材目录 |
| `domo` | 原样复制 `domo/` 里的头像和清单 | `desktop/`、`mobile/` 各自的头像素材目录 |
| `wall` | 原样复制 `wall/` 里的榫卯压印 | `desktop/`、`mobile/` 各自的压印素材目录 |

生成物提交在使用方的仓库里，这里不存。各端构建和打包只用自己仓库里的文件，不需要检出本仓库；重新生成或检查是否过期时才需要。

## 目录

| 路径 | 内容 |
| --- | --- |
| `SPEC.md` | 界面规范：这些 token 怎么用 |
| `tokens/primitive.json` | 不随深浅变的：字号、尺寸、间距、圆角、工具图标色、头像渐变、动画时长、字体 |
| `tokens/semantic.light.json`、`tokens/semantic.dark.json` | 随深浅变的：按用途命名的颜色和阴影。两份的名字要一致 |
| `tokens/themes.json` | 内置主题：`<主题>.<soft 或 strong>.<light 或 dark>`，`soft` 是淡（默认），`strong` 是浓。`plain` 是默认主题。每一份的 token 名字要一致，每一项的用途见 `SPEC.md` 的“主题” |
| `wall/` | 背景的榫卯压印，可平铺的 SVG，按浓淡和深浅各一张：`joint-<soft 或 strong>-<light 或 dark>.svg` |
| `icons/line.mjs` | 线条图标的定义，说明见下文 |
| `icons/objects/` | 电脑和项目的彩色图标，说明见下文 |
| `domo/` | Domo 的内置头像，说明见下文 |
| `build.mjs` | 生成脚本 |
| `check.mjs` | 内置主题的对比度检查，`build.mjs` 每次运行都先跑，不合格就报错 |

颜色写 `#rrggbb` 或 `#rrggbbaa`，尺寸写 `px`。字号和尺寸分桌面（`desktop`）和手机（`phone`），各有小、标准、大三档。行高 `line` 默认两端共用，手机要不同时写在 `phone.line` 里。

## HTML 产物

改 `artifact.css` 后，桌面运行 `pnpm gen`，手机运行 `node ../design/build.mjs artifact=assets/artifact.gen.css`（路径由使用方指定）。末尾加 `--check` 校验。两端使用相同的 CSS，仅为 `source: "artifact"` 的 `text/html` 响应在页面样式之前插入。保留文档类型，原件不变。主题变化时重新加载会重置页面内的临时状态。

客户端在同一层中提供 `@layer tenon { :root { color-scheme: light; … } }`，深色用 `dark`。变量和 token 对应如下。页面可以直接使用这些变量，也可以用普通 CSS 覆盖默认样式。

| 变量（统一加 `--tenon-` 前缀） | token |
| --- | --- |
| `bg`, `card`, `text`, `muted`, `border` | surface.app, surface.raised, text.body, text.secondary, border.strong |
| `accent`, `on-accent`, `link` | accent.default, accent.text, accent.link（含自选强调色） |
| `success`, `warning`, `error` | status.success, status.waiting, status.error |
| `chart-1` 到 `chart-5` | accent.link, status.tool, status.background, status.waiting-dot, status.error |
| `radius`, `font`, `mono` | radius.md, font.sans, font.mono |

可选类为 `.tenon-card`（卡片）、`.tenon-grid`（响应式网格）、`.tenon-tag`（标签）、`.tenon-number`（大数字）。

## 改 token

需要 Node 24 和 pnpm 12，本仓库检出为 `design/`，与 `desktop/`、`mobile/` 并排，首次先运行 `pnpm install`。

1. 改 `tokens/*.json`，在本仓库提交。
2. 在 `desktop/` 运行 `pnpm gen`，提交生成物。
3. 在 `mobile/` 运行 `node ../design/build.mjs dart=lib/ui/tokens.gen.dart`，提交生成物。手机端要用新增的颜色时，再到 `lib/ui/theme.dart` 的 `TenonColors` 里接上。内置主题在 `builtinThemes['sky']!.soft.dark.surfaceRaised` 这样的位置，`.soft` 是淡，`.strong` 是浓。

命令末尾加 `--check` 只比较不写文件，生成物过期时退出码为 1。桌面端对应 `pnpm gen:check`。

## 图标

用法和画法见[界面规范](SPEC.md#图标)。

**线条图标**在 `icons/line.mjs`，每项是 `[主形状, 细节, 实心点, 选中时的淡底]`，值是 24×24 网格里的 SVG 路径。没写淡底时用主形状，只有线条、没有主形状的图标没有淡底。

- 桌面端生成 `XxxIcon` 组件。默认和文字一样大，用 `size-*` 类名改大小，线宽随实际大小算。选中传 `weight="fill"`。
- 手机端生成 `LineIcons.xxx`，类型是 `LineIconData`：`line` 描边，`dots` 填实，`tone` 是选中时的淡底，不透明度为 `LineIconData.toneOpacity`，没有的是空字符串。线宽用 `LineIconData.strokeWidth(边长)`，单位是逻辑像素，路径缩放后再按它描边。

**彩色图标**在 `icons/objects/<名字>.png`，96×96，透明底。`manifest.json` 记录名称和分组：`computers` 是电脑可选的图标，`projects` 是项目可选的图标，分成几组，每组的 `items` 和 `computers` 写法相同，`name` 是文件名，`zh`、`en` 是名称。名字存进用户数据，发布后不能改，也不能删。

技术栈图标用 `stack-` 前缀。原图来自 Devicon（`@iconify-json/devicon` 1.2.96），转为 96×96 PNG。Electron、Kotlin 和 Python 按矢量图形边界等比居中，长边铺满画布，Python 去掉底下的独立投影。MIT 许可证随图标复制，见 [DEVICON-LICENSE.txt](icons/objects/DEVICON-LICENSE.txt)。各自的商标归原权利人所有。

改了图标后，桌面端在 `desktop/` 运行 `pnpm gen`。手机端在 `mobile/` 运行下面的命令，路径由手机端定：

```sh
node ../design/build.mjs icons-dart=<Dart 文件> objects=<素材目录>
```

## Domo 头像

`domo/<类别>/<名字>/<图层>.webp`，`geo` 是几何，`wood` 是木头，各 12 个。图层都是 256×256 的透明图，铺满同一个正方形，按下表从下到上叠放。底色和圆角由各端绘制，不跟着动。

| 状态 | 图层 | 动作 |
| --- | --- | --- |
| 闲置 | `body`、`idle` | 静止 |
| 工作中 | `body`、`working-eyes`、`working-pupils` | 身体按类别的 `work`，瞳孔按 `scan`，共用 `workMs` |
| 需要你处理 | `body`、`needs` | 身体按类别的 `needs`，眼睛按 `blink`，共用 `needsMs` |
| 出错 | `body`、`error` | 进入时按 `shake` 动一次，时长 `errorMs` |

`domo/manifest.json` 记录名字、底色和动作。`backgrounds` 是可选的底色，每个形象的 `background` 是默认用哪一个。形象和底色的名字存进用户数据，发布后不能改。坐标和位移都是整张图边长的比例，左上角为原点。`scale` 是整张图的边长占头像边长的比例，居中放，动作的幅度跟着缩小。增加形象或改动作后，要确认各状态都不超出圆形的底。

- `work`、`needs`、`shake` 的每一项依次是进度、Y 位移、顺时针角度、X 缩放、Y 缩放，以 `pivot` 为中心，先缩放、再旋转、再平移。`needs` 里向上（负数）的位移要乘该形象的 `jumpScale`。
- `scan` 的每一项是进度和行程，位移为行程乘 `pupilRange.x` 的下限。
- `blink` 的每一项是进度和 `needs` 图层的 Y 缩放，以 `eyes.center` 为中心。
- 相邻两项之间按 `curve`（三次贝塞尔）插值。
- 几个头像同时显示时错开相位。系统设置减少动态效果时全部静止。

改了 `domo/` 后，在各端运行带 `domo=<目录>` 的生成命令，提交复制的文件。
