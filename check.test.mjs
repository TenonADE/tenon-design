import assert from "node:assert/strict";
import test from "node:test";
import { problems } from "./check.mjs";
import themes from "./tokens/themes.json" with { type: "json" };
import light from "./tokens/semantic.light.json" with { type: "json" };

test("输入底可接近弹窗底色，文字与输入底仍须可读", () => {
  const check = (input) => problems("素净", false, (name) => {
    if (name === "surface.input-popover") return input;
    const [group, key] = name.split(".");
    return themes.plain.soft.light[name] ?? light[group][key].$value;
  });
  assert.deepEqual(check("#f6f6f6"), []);
  assert.ok(check("#111111").some(message => message.includes("text.primary 在 surface.input-popover")));
});
