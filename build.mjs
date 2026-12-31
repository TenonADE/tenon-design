// 由 tokens/*.json（DTCG）和 icons/line.mjs 生成各端用的文件，由各端在自己的仓库里调用：
//   node ../design/build.mjs css=<路径> artifact=<路径> theme=<路径> dart=<路径> icons=<路径> icons-dart=<路径> domo=<目录> objects=<目录> wall=<目录> [--check]
// domo、objects 和 wall 是原样复制 domo/、icons/objects/ 和 wall/。路径相对当前目录。--check 只比较，不写文件。
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import StyleDictionary from "style-dictionary";
import { problems } from "./check.mjs";
import { ICONS, SOLID_MODE, STROKE, TONE_OPACITY } from "./icons/line.mjs";

const NOTE = "由 tenon-design 的 tokens/*.json 生成，请勿手改。";
const ICON_NOTE = "由 tenon-design 的 icons/line.mjs 生成，请勿手改。";
const SIZES = ["small", "standard", "large"];
const read = async (name) => JSON.parse(await readFile(join(import.meta.dirname, "tokens", `${name}.json`), "utf8"));

const [primitive, themes] = await Promise.all(["primitive", "themes"].map(read));

/** `{"a.b": value}` 转成 DTCG 的嵌套写法。主题里只有颜色。 */
function nested(values) {
  const root = {};
  for (const [name, $value] of Object.entries(values)) {
    const [group, key] = name.split(".");
    (root[group] ??= {})[key] = { $type: "color", $value };
  }
  return root;
}

const isPrimitive = (token) => token.filePath && basename(token.filePath) === "primitive.json";
const isScale = (token) => ["type", "size"].includes(token.path[0]);

// 默认主题是淡的素净，它的取值和 semantic 一起组成完整的一套。
async function build(mode, selector, filter) {
  const sd = new StyleDictionary({
    source: ["primitive", `semantic.${mode}`].map((name) => join(import.meta.dirname, "tokens", `${name}.json`)),
    tokens: nested(themes.plain.soft[mode]),
    usesDtcg: true,
    log: { verbosity: "silent", warnings: "disabled" },
    platforms: {
      css: {
        prefix: "tn",
        transforms: ["name/kebab", "fontFamily/css", "shadow/css/shorthand"],
        files: [
          {
            destination: "tokens.css",
            format: "css/variables",
            filter,
            options: { selector, outputReferences: true, showFileHeader: false },
          },
        ],
      },
    },
  });
  const [file] = await sd.formatPlatform("css");
  const { allTokens } = await sd.getPlatformTokens("css");
  return { css: String(file.output), tokens: allTokens };
}

const light = await build("light", ":root", (token) => !isScale(token));
const dark = await build("dark", ["@media (prefers-color-scheme: dark)", ":root"], (token) => !isPrimitive(token));

const failed = Object.entries(themes).flatMap(([id, tones]) => Object.entries(tones).flatMap(([tone, modes]) =>
  Object.entries({ light, dark }).flatMap(([mode, { tokens }]) => {
    const fixed = Object.fromEntries(tokens.map((token) => [token.path.join("."), token.$value]));
    return problems(`${id} ${tone} ${mode}`, mode === "dark", (name) => modes[mode][name] ?? fixed[name]);
  })));
if (failed.length) throw new Error(`内置主题不合格：\n${failed.join("\n")}`);

/** 桌面的字号和尺寸，随 <html data-size> 换档，不写时是标准。 */
function scaleCss(size) {
  const vars = ["type", "size"].flatMap((group) => Object.entries(primitive[group]).flatMap(([name, item]) => [
    `--tn-${group}-${name}: ${item.desktop[size].$value};`,
    ...(group === "type" && size === "standard" ? [`--tn-type-${name}-weight: ${item.weight.$value};`, `--tn-type-${name}-line: ${item.line.$value};`] : []),
  ]));
  return `${size === "standard" ? ":root" : `:root[data-size="${size}"]`} {\n${vars.map((line) => `  ${line}\n`).join("")}}\n`;
}

const pair = (token) => [token.path.join("."), {
  type: token.$type,
  light: token.$value,
  dark: dark.tokens.find((other) => other.name === token.name).$value,
}];
const isFixed = ({ path: [group, name] }) => ["status", "tool", "avatar", "avatar-image", "shadow"].includes(group) || (group === "radius" && name === "full");
const isThemeable = (token) => !isFixed(token) && ["surface", "text", "border", "accent", "wall", "shade", "radius", "font"].includes(token.path[0]);
const pairs = (filter) => Object.fromEntries(light.tokens.filter(filter).map(pair));

function themeTs() {
  const value = (name, data) => `export const ${name} = ${JSON.stringify(data, null, 2)} as const;\n`;
  return [
    `// ${NOTE}\n// 随主题变的 token，以及界面共用的颜色、圆角和字体。\n${value("themeTokens", pairs(isThemeable))}`,
    `// 不随主题变的 token：状态、工具和头像颜色，阴影的形状，全圆角。阴影里的颜色取自主题的 shade。\n${value("fixedTokens", pairs(isFixed))}`,
    `// 内置主题，plain 是默认。每套有淡（soft，默认）和浓（strong）。\n${value("builtinThemes", themes)}`,
  ].join("\n");
}

const camel = (parts) => parts.join("-").replace(/-(\w)/g, (_, char) => char.toUpperCase());
// CSS 的透明度在末尾，Dart 的在开头。
const dartColor = (hex) => `Color(0x${hex.slice(7) || "ff"}${hex.slice(1, 7)})`;
const dartNumber = (value) => {
  const n = parseFloat(value);
  return Number.isInteger(n) ? n.toFixed(1) : String(n);
};
const dartClass = (name, fields) =>
  `\nabstract final class ${name} {\n${fields.map(([field, value]) => `  static const ${field} = ${value};\n`).join("")}}\n`;

const themed = (mode, color) => (color.startsWith("{") ? themes.plain.soft[mode][color.slice(1, -1)] : color);

function dartValue({ $type, $value, original }, mode) {
  if ($type === "color") return dartColor($value);
  if ($type !== "shadow") return dartNumber($value);
  const { offsetX, offsetY, blur, spread, color } = original.$value;
  return `BoxShadow(offset: Offset(${dartNumber(offsetX)}, ${dartNumber(offsetY)}), blurRadius: ${dartNumber(blur)}, spreadRadius: ${dartNumber(spread)}, color: ${dartColor(themed(mode, color))})`;
}

function dart() {
  const fields = (tokens, mode) => tokens.map((token) => [camel(token.path), dartValue(token, mode)]);
  const modeFields = (tokens, mode) => fields(tokens.filter((token) => !isPrimitive(token)), mode);
  const group = (name, start = 1) => light.tokens.filter((token) => token.path[0] === name).map((token) => [camel(token.path.slice(start)), dartValue(token)]);
  const list = (item, platform = "phone") => `[${SIZES.map((size) => dartNumber(item[platform][size].$value)).join(", ")}]`;
  const themeKeys = Object.keys(themes.plain.soft.light);
  const theme = (values) => `ThemeColors(${themeKeys.map((key) => `${camel(key.split("."))}: ${dartColor(values[key])}`).join(", ")})`;
  const tone = ({ light, dark }) => `(light: ${theme(light)}, dark: ${theme(dark)})`;
  return [
    `// ${NOTE}\n// dart format off\nimport 'package:flutter/painting.dart';\n`,
    dartClass("LightTokens", modeFields(light.tokens, "light")),
    dartClass("DarkTokens", modeFields(dark.tokens, "dark")),
    dartClass("RadiusTokens", fields(light.tokens.filter((token) => token.path[0] === "radius"))),
    dartClass("SpaceTokens", fields(light.tokens.filter((token) => token.path[0] === "space"))),
    dartClass("AvatarImageTokens", group("avatar-image")),
    "\n/// 头像的渐变，从上到下。放表情时的淡底随深浅变，在各套颜色的 avatar*Tint。",
    `\nconst avatarGradients = <String, List<Color>>{\n${Object.entries(primitive.avatar).map(([name, { from, to }]) => `  '${name}': [${dartColor(from.$value)}, ${dartColor(to.$value)}],\n`).join("")}};\n`,
    "\n/// 一种文字角色。sizes 依次是小、标准、大。\nfinal class TypeToken {\n  const TypeToken(this.sizes, this.weight, this.height);\n  final List<double> sizes;\n  final int weight;\n  final double height;\n}\n",
    dartClass("TypeTokens", Object.entries(primitive.type).map(([name, item]) => [name, `TypeToken(${list(item)}, ${item.weight.$value}, ${(item.phone.line ?? item.line).$value})`])),
    "\n/// 手机的尺寸，依次是小、标准、大。",
    dartClass("SizeTokens", [
      ...Object.entries(primitive.size).map(([name, item]) => [camel([name]), `<double>${list(item)}`]),
      ["stepRow", `<double>${list(primitive.size.row, "desktop")}`],
    ]),
    `\n/// 一套内置主题在一种浓淡、一种深浅下的颜色。\nfinal class ThemeColors {\n  const ThemeColors({${themeKeys.map((key) => `required this.${camel(key.split("."))}`).join(", ")}});\n${themeKeys.map((key) => `  final Color ${camel(key.split("."))};\n`).join("")}}\n`,
    "\ntypedef ThemeTone = ({ThemeColors light, ThemeColors dark});\n",
    "\n/// 内置主题，plain 是默认。每套有淡（soft，默认）和浓（strong）。[LightTokens] 和 [DarkTokens] 里是淡的 plain。\n/// 卡片和我的消息的阴影，形状取 [LightTokens] 和 [DarkTokens] 的 shadowCard*、shadowLift、shadowMine*，颜色换成主题的 shade*。",
    `\nconst builtinThemes = <String, ({ThemeTone soft, ThemeTone strong})>{\n${Object.entries(themes).map(([name, { soft, strong }]) => `  '${name}': (soft: ${tone(soft)}, strong: ${tone(strong)}),\n`).join("")}};\n`,
  ].join("");
}

const lineIcons = Object.entries(ICONS).map(([name, [shape, detail, dots = "", tone = shape]]) => ({
  name, shape, detail, line: shape + detail, dots, tone, solid: SOLID_MODE[name] ?? "",
}));

/** 桌面的线条图标。容器单位取的是图标自己的边长，线宽随它算。 */
function iconsTsx() {
  const args = ({ shape, detail, line, dots, tone, solid }) =>
    [shape, detail, line, dots, tone, solid].map((path) => JSON.stringify(path)).join(", ");
  return `// ${ICON_NOTE}
import { useId, type ReactElement, type SVGProps } from "react";

export type IconWeight = "regular" | "fill" | "solid";
export interface IconProps extends SVGProps<SVGSVGElement> {
  /** fill 是双色柔面（多一层淡底），solid 是实心微标（主形状填实、内部细节透明镂空）。 */
  weight?: IconWeight;
}
export type Icon = (props: IconProps) => ReactElement;

const make = (shape: string, detail: string, line: string, dots: string, tone: string, solidMode: string): Icon => function LineIcon({ weight, style, ...rest }) {
  const maskId = useId();
  if (weight === "solid") {
    const strokeStyle = { vectorEffect: "non-scaling-stroke" as const, strokeWidth: "calc(${STROKE.base * 1.35}px + ${STROKE.scale * 135}cqw)" };
    if (!shape) {
      return (
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
          style={{ containerType: "inline-size", ...style }} {...rest}>
          {line && <path d={line} style={strokeStyle} />}
          {dots && <path d={dots} fill="currentColor" stroke="none" />}
        </svg>
      );
    }
    if (solidMode === "ring") {
      return (
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
          style={{ containerType: "inline-size", ...style }} {...rest}>
          <path d={shape} fill="currentColor" stroke="none" opacity={0.24} />
          {line && <path d={line} style={strokeStyle} />}
        </svg>
      );
    }
    if (solidMode === "keep") {
      return (
        <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
          style={{ containerType: "inline-size", ...style }} {...rest}>
          <path d={shape} fill="currentColor" stroke="none" />
          {detail && <path d={detail} style={{ vectorEffect: "non-scaling-stroke", strokeWidth: "calc(${STROKE.base * 1.2}px + ${STROKE.scale * 120}cqw)" }} />}
          {dots && <path d={dots} fill="currentColor" stroke="none" />}
        </svg>
      );
    }
    const cut = detail || dots;
    return (
      <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" style={{ containerType: "inline-size", ...style }} {...rest}>
        {cut && (
          <defs>
            <mask id={maskId}>
              <rect width="24" height="24" fill="white" />
              {detail && <path d={detail} stroke="black" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />}
              {dots && <path d={dots} fill="black" stroke="none" />}
            </mask>
          </defs>
        )}
        <path d={shape} fill="currentColor" mask={cut ? \`url(#\${maskId})\` : undefined} />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
      style={{ containerType: "inline-size", ...style }} {...rest}
    >
      {weight === "fill" && tone && <path d={tone} fill="currentColor" stroke="none" opacity={${TONE_OPACITY}} />}
      {line && <path d={line} style={{ vectorEffect: "non-scaling-stroke", strokeWidth: "calc(${STROKE.base}px + ${STROKE.scale * 100}cqw)" }} />}
      {dots && <path d={dots} fill="currentColor" stroke="none" />}
    </svg>
  );
};

${lineIcons.map((icon) => `export const ${icon.name}Icon = /* @__PURE__ */ make(${args(icon)});\n`).join("")}`;
}

/** 手机的线条图标，只有路径数据，由手机端绘制。 */
const iconsDart = () => `// ${ICON_NOTE}
// dart format off

/// 一个线条图标，坐标在 24×24 的网格里，路径为空时用空字符串表示。
final class LineIconData {
  const LineIconData(this.shape, this.detail, this.line, this.dots, this.tone, [this.solidMode = '']);

  /// 主形状，实心模式填实这一段。
  final String shape;

  /// 细节，实心模式默认从主形状透明镂空。
  final String detail;

  /// 完整描边，圆头圆角，线宽见 [strokeWidth]。
  final String line;

  /// 填实的点，和描边同色。
  final String dots;

  /// 选中或双色柔面时垫在下面的淡底，同色，不透明度 [toneOpacity]。
  final String tone;

  /// 实心模式的特殊画法：'keep' 保留细节描边，'ring' 保留圆环镂空，空字符串按默认透明镂空。
  final String solidMode;

  static const toneOpacity = ${TONE_OPACITY};

  /// 图标边长为 size 时的线宽，都是逻辑像素，不随图标一起缩放。
  static double strokeWidth(double size) => ${STROKE.base} + size * ${STROKE.scale};
}

abstract final class LineIcons {
${lineIcons.map(({ name, shape, detail, line, dots, tone, solid }) => `  static const ${name[0].toLowerCase()}${name.slice(1)} = LineIconData('${shape}', '${detail}', '${line}', '${dots}', '${tone}'${solid ? `, '${solid}'` : ""});\n`).join("")}}
`;

const formats = {
  artifact: () => readFile(join(import.meta.dirname, "artifact.css"), "utf8"),
  icons: iconsTsx,
  "icons-dart": iconsDart,
  css: () => [`/* ${NOTE} */`, light.css, ...["standard", "small", "large"].map(scaleCss), dark.css].join("\n"),
  theme: themeTs,
  dart,
};

/** 原样复制的目录。 */
const folders = { domo: "domo", objects: "icons/objects", wall: "wall" };

async function sameFolder(from, to) {
  const files = (await readdir(from, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile()).map((entry) => relative(from, join(entry.parentPath, entry.name)));
  const same = await Promise.all(files.map(async (file) =>
    (await readFile(join(from, file))).equals(await readFile(join(to, file)).catch(() => Buffer.alloc(0)))));
  return same.every(Boolean);
}

const args = process.argv.slice(2);
for (const arg of args.filter((item) => item !== "--check")) {
  const [format, path] = arg.split("=");
  if (folders[format]) {
    const from = join(import.meta.dirname, folders[format]);
    if (!args.includes("--check")) {
      await cp(from, path, { recursive: true });
      console.log(`已复制 ${path}`);
    } else if (await sameFolder(from, path)) {
      console.log(`${path} 已是最新`);
    } else {
      console.error(`${path} 与 tenon-design 的 ${folders[format]}/ 不一致，请重新复制`);
      process.exitCode = 1;
    }
    continue;
  }
  const content = await formats[format]();
  if (!args.includes("--check")) {
    await writeFile(path, content);
    console.log(`已生成 ${path}`);
  } else if ((await readFile(path, "utf8").catch(() => "")) === content) {
    console.log(`${path} 已是最新`);
  } else {
    console.error(`${path} 与 tenon-design 不一致，请重新生成`);
    process.exitCode = 1;
  }
}
