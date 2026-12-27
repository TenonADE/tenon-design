# 界面规范

桌面端和手机端共用。数值都在 [`tokens/`](tokens/)，每一项的用途写在它的 `$description` 里。这里只写规则。

## 总则

1. 组件里只用 token 名字，不写颜色值、字号数字和圆角数字。缺了先补 token。
2. 靠底色分层，不靠线。卡片不描边，一屏内的分隔线尽量少。
3. 桌面端所有页面共用整窗背景（`wall`），设置、用量和插件也透出同一层背景。移动端在会话页显示背景。侧栏、列表卡片和代码阅读区保持纯色底。换了背景图，文字也都在卡片或玻璃底（`surface.glass`）上。
4. 文字对比度不低于 4.5:1，图标、圆点和头像字母不低于 3:1。头像旁边一定另有项目名。

## 字号和尺寸

- 字号只有 7 种角色：`page`、`title`、`body`、`ui`、`meta`、`code`、`micro`。字重只用 400、500、600、700。
- 用户可以选小、标准、大。字号、行高、图标一起换档，间距和圆角不变。手机在系统字号的基础上再套这一档。
- `ui` 默认 400，未读和两行列表的名称用 600。
- 手机可点的区域不小于 44 px，看上去更小的按钮要补足点击范围。工具摘要和单步入口保持这个高度。展开后的步骤明细整行可点，最小行高跟随桌面 `size.row`，小、标准、大分别为 28、30、34，文字换行后按内容增高。
- 两行列表分两档：Domo 和联系人式列表用 `size.row-tall` 和 `size.avatar`；状态视图、“需要你”、稍后提醒和更早里的对话用 `size.row-medium` 和 `size.avatar-medium`。两档上下相邻时，小头像在大头像的列里居中，文字左缘对齐。单行列表用 `size.row` 和 `size.icon`。下一层的图标对齐上一层的文字，每层缩进 `size.indent`。

## 圆角、间距和阴影

- 里层圆角比外层小一级。
- Agent 的纯文字回复靠左，短句随内容收窄，长文最多占满对话栏，不额外留右边距。含思考、工具调用或其他可展开内容时，整张卡片占满对话栏，外观预览里的编辑示例也一样。
- 自己的消息靠右，短句随内容收窄。限宽以对话栏实际可用宽度为准。桌面端最多占 70%。移动端 600 及以下左侧至少留 64，840 及以上最多占 70%，中间按两端的左边距线性过渡。移动端尺寸均为逻辑像素。
- 自己的消息下方靠右显示发送时间和复制，Agent 每轮的操作行放在卡片下方靠左。完成后依次显示复制、可用的分叉操作、本地结束时刻和整轮用时。用时满一小时后只写小时和分钟，例如「16:47 · 用时 2 小时 7 分」。处理中沿用各端加载动画，显示已用时长和状态。最新一轮有累计金额才追加，标明累计范围。缺正文时隐藏复制，缺结束时间时不显示时刻，缺任一起止时间时不显示用时。桌面上这一行和下一张独立卡片之间留 8 px。外观预览遵循同一布局。
- 手机和平板的时间和复制操作放在同一行，自己气泡下方占 32，Agent 正文下方占 33。复制按钮的点击范围为 44 × 44，透明部分向上延伸，避开 Agent 正文和工具操作。下一张卡片前不再加一份留白。
- 间距只取 `space` 里的 6 个值。图标和文字之间用 8，卡片内边距用 16。设置页的列表卡片，分组标题放在卡片上方外部（`meta`、`text.secondary`），卡片内每行横向内边距 16，行间仅用 `border.subtle` 分隔，不再在卡片内再套一层卡片。
- 灰底上的卡片没有阴影。背景上的消息和输入区用 `shadow.1`，浅色下自己的消息再叠一层 `shadow.mine`（向下 2 px，模糊 7 px，约 15% 不透明度），深色保持单层阴影。侧栏、底栏、菜单和悬浮的圆按钮用 `shadow.2`。

## 颜色

- `accent.default` 是主要按钮的底，上面放 `accent.text`。强调色的文字和图标用 `accent.link`，在选中底和我的消息上同样要看得清。浅色气泡里的引用链接和备注与气泡底色的对比度至少为 4.5:1，仅在气泡内调整。`accent.vivid` 只给悬浮圆按钮，上面放白色图标。
- `surface.selected` 是选中底，`surface.mine` 是我的消息。
- 状态色固定，主题改不了。橙色只表示需要用户处理，绿色只表示通过或新增。红色只表示失败、删除、额度耗尽临界（>95%）和“完全放手”这一档权限：选中时的图标和文字，以及权限菜单里的这一项，都用 `status.error`。停止并归档、移除、删除这类危险按钮的底用 `status.error-solid`，上面放白字。
- 额度进度条和数值分 3 档：≤70% 用主题强调色（`accent.link`），>70% 用偏黄色（`status.caution`），>95% 用红色（`status.error`）。桌面端和手机端共用这一套颜色与阈值。
- `status.running`、`status.background`、`status.unread` 和 `status.waiting-dot` 只画图形，不写字。
- 工具图标是 `tool` 颜色的圆底加白色图标，失败时换成 `tool.fail`。步骤摘要左侧保留展开箭头，右侧按发生顺序叠放最近三步的图标，超过三步时在末尾标“+N”。思考和重复调用各算一步。展开后的各条明细在左侧保留独立图标。

## 主题

- 内置 6 套：晴空 `sky`（默认）、薄荷 `mint`、暖阳 `amber`、紫藤 `lilac`、蔷薇 `rose`、素净 `plain`。一套主题是背景、强调色、选中底和我的消息。
- 深色有两种底调：石墨（默认）和深蓝。
- 用户还可以自选强调色，把背景换成纯色或自己的图片。图片只存在本机，可以调淡化程度。
- 自选的强调色由各端用同一个算法算出其余几种。“调”是每步朝目标色混入 6%，每步取整到 8 位，直到满足条件，最多 100 步：
  1. `accent.default`：把选的颜色朝黑色调，直到和白字的对比度不低于 4.6。
  2. `surface.selected`：`accent.default` 混入 `surface.sidebar`，浅色 87%，深色 62%。`surface.mine` 同理，浅色 74%，深色 45%。
  3. `accent.link`：把 `accent.default` 朝黑色（深色时朝白色）调，直到在 `surface.selected`、`surface.raised`、`surface.sidebar`、`surface.app`、`surface.field` 上都不低于 4.6。
  4. `accent.vivid`：`accent.default` 混入 15% 白色，再朝黑色调，直到和白色图标的对比度不低于 3.1。
- 背景没有图案，只有渐变，写法是：

```css
radial-gradient(85% 90% at 0 0, <wall.top-left>, transparent 72%),
radial-gradient(80% 85% at 100% 0, <wall.top-right>, transparent 74%),
radial-gradient(85% 85% at 100% 100%, <wall.bottom-right>, transparent 72%),
<wall.base>
```

## 图标

用 [Phosphor](https://phosphoricons.com)（MIT），平时用 regular，选中和彩色底上用 fill。Agent 用各自的商标图形。

## 项目头像

只用在两行列表和任务页顶栏。圆形，右下角嵌 Agent 图标，图标外圈用所在底色隔开。

- 没改过时显示字母：取项目名最后一段的前两个字母，中文名取第一个字。`tenon-desktop` 是 De，`tenon` 是 Te。
- 可以改成文字（最多两个字）、内置图标、表情或图片。
- 背景是 `avatar` 的 8 种渐变。默认按项目文件夹名自动分配，各端一致，换主题和改显示名都不变，算法见下。用户也可以指定。只看 `Project.color`，以前存在图标里的颜色（`icon.color`）不用。
- 文字和图标是白色，压在渐变上。表情换成同色的淡底（`avatar.<颜色>.tint`）。图片铺满，不用背景色。
- 图片裁成正方形，压成边长不超过 256、不超过 64 KB，格式是 WebP、JPEG 或 PNG。
- 单行列表里不放字母：表情和图标直接显示，图片显示成小圆图，文字头像和没改过的显示文件夹图标。
- Domo 用自己的内置形象，同样是圆形，不带 Agent 图标。

自动分配颜色：取项目文件夹名的 UTF-8 字节，按 32 位 FNV-1a 算出无符号整数，取最高 3 位（0–7），依次对应 `blue`、`indigo`、`pink`、`violet`、`teal`、`green`、`olive`、`slate`。

可选的内置图标如下，左边是存进用户数据的名字，发布后不能改，右边是 Phosphor 的图标。以前存下的 `laptop`、`mini-pc` 照常显示，不再列为项目的选项。

| 名字 | 图标 | 名字 | 图标 | 名字 | 图标 |
| --- | --- | --- | --- | --- | --- |
| `code` | code | `cloud` | cloud | `music` | music-notes |
| `terminal` | terminal-window | `chart` | chart-bar | `game` | game-controller |
| `globe` | globe | `shield` | shield-check | `shop` | shopping-bag |
| `phone` | device-mobile | `wrench` | wrench | `flask` | flask |
| `desktop` | monitor | `book` | book-open | `lightbulb` | lightbulb |
| `server` | hard-drives | `document` | file-text | `rocket` | rocket-launch |
| `database` | database | `palette` | palette | `heart` | heart |
| `cube` | cube | `camera` | camera | `house` | house |

可选的表情：📊 📝 📚 💰 🛒 📷 🎨 🎮 🎵 🌐 📱 🤖 🧪 🔧 🚀 🏠 🔒 🌱 💡 ⭐ 🐳 🍀 🔥 🎯，也可以自己输入一个。
