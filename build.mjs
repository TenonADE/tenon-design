// 由 tokens/*.json（DTCG）生成各端用的文件，由各端在自己的仓库里调用：
//   node ../design/build.mjs css=<路径> theme=<路径> dart=<路径> domo=<目录> [--check]
// domo 是原样复制 domo/ 里的头像。路径相对当前目录。--check 只比较，不写文件。
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import StyleDictionary from "style-dictionary";

const NOTE = "由 tenon-design 的 tokens/*.json 生成，请勿手改。";
const isSemantic = (token) => basename(token.filePath).startsWith("semantic.");

async function build(theme, selector, onlySemantic) {
  const sd = new StyleDictionary({
    source: ["primitive", `semantic.${theme}`].map((name) => join(import.meta.dirname, "tokens", `${name}.json`)),
    usesDtcg: true,
    log: { verbosity: "silent" },
    platforms: {
      css: {
        prefix: "tn",
        transforms: ["name/kebab", "fontFamily/css"],
        files: [
          {
            destination: "tokens.css",
            format: "css/variables",
            filter: onlySemantic ? isSemantic : undefined,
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

const light = await build("light", ":root", false);
const dark = await build("dark", ["@media (prefers-color-scheme: dark)", ":root"], true);

// 主题文件能改语义颜色、圆角和字体；调色板和动画时长不开放。
const themeTokens = Object.fromEntries(light.tokens
  .filter((token) => isSemantic(token) || ["radius", "font"].includes(token.path[0]))
  .map((token) => [token.path.join("."), {
    type: token.$type,
    light: token.$value,
    dark: dark.tokens.find((other) => other.name === token.name).$value,
  }]));

// 手机端只用语义颜色和圆角。
function dartClass(name, tokens) {
  const lines = tokens.map(({ path, $type, $value }) => {
    const field = path.join("-").replace(/-(\w)/g, (_, char) => char.toUpperCase());
    // CSS 的透明度在末尾，Dart 的在开头。
    const value = $type === "color" ? `Color(0x${$value.slice(7) || "ff"}${$value.slice(1, 7)})` : parseFloat($value).toFixed(1);
    return `  static const ${field} = ${value};\n`;
  });
  return `\nabstract final class ${name} {\n${lines.join("")}}\n`;
}

const formats = {
  css: () => [`/* ${NOTE} */`, light.css, dark.css].join("\n"),
  theme: () => `// ${NOTE}\nexport const themeTokens = ${JSON.stringify(themeTokens, null, 2)} as const;\n`,
  dart: () => `// ${NOTE}\nimport 'dart:ui';\n`
    + dartClass("LightTokens", light.tokens.filter(isSemantic))
    + dartClass("DarkTokens", dark.tokens.filter(isSemantic))
    + dartClass("RadiusTokens", light.tokens.filter((token) => token.path[0] === "radius")),
};

const domo = join(import.meta.dirname, "domo");

async function sameDomo(path) {
  const files = (await readdir(domo, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile()).map((entry) => relative(domo, join(entry.parentPath, entry.name)));
  const same = await Promise.all(files.map(async (file) =>
    (await readFile(join(domo, file))).equals(await readFile(join(path, file)).catch(() => Buffer.alloc(0)))));
  return same.every(Boolean);
}

const args = process.argv.slice(2);
for (const arg of args.filter((item) => item !== "--check")) {
  const [format, path] = arg.split("=");
  if (format === "domo") {
    if (!args.includes("--check")) {
      await cp(domo, path, { recursive: true });
      console.log(`已复制 ${path}`);
    } else if (await sameDomo(path)) {
      console.log(`${path} 已是最新`);
    } else {
      console.error(`${path} 与 tenon-design 的 domo/ 不一致，请重新复制`);
      process.exitCode = 1;
    }
    continue;
  }
  const content = formats[format]();
  if (!args.includes("--check")) {
    await writeFile(path, content);
    console.log(`已生成 ${path}`);
  } else if ((await readFile(path, "utf8").catch(() => "")) === content) {
    console.log(`${path} 已是最新`);
  } else {
    console.error(`${path} 与 tenon-design 的 tokens/ 不一致，请重新生成`);
    process.exitCode = 1;
  }
}
