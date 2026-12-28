// 内置主题的底线：淡浓、深浅每一种都要看得清。build.mjs 每次生成和比较前先跑，不合格就停下。
const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

/** 半透明的 top 叠在不透明的 under 上。 */
function over(top, under) {
  const alpha = top.length > 7 ? parseInt(top.slice(7), 16) / 255 : 1;
  const base = channels(under);
  return "#" + channels(top).map((c, i) => Math.round(c * alpha + base[i] * (1 - alpha)).toString(16).padStart(2, "0")).join("");
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** color(name) 取一种外观下的 token，返回不合格的项。 */
export function problems(label, dark, color) {
  const found = [];
  const atLeast = (name, text, under, least) => {
    const ratio = contrast(text, under);
    if (ratio < least) found.push(`${label}：${name} 只有 ${ratio.toFixed(2)}，要 ${least}`);
  };
  const corners = ["base", "top-left", "top-right", "bottom-right"].map((name) => color(`wall.${name}`));
  const walls = [...corners, ...corners.map((under) => over(color("wall.glow"), under))];
  const card = color("surface.raised");
  // 用户的图片可能是任何颜色，按最不利的一种算。
  const glass = over(color("surface.glass"), dark ? "#ffffff" : "#000000");
  const grounds = {
    卡片: [card, over(color("surface.selected"), card), color("surface.field"), color("surface.code"), color("surface.popover")],
    背景: [...walls, ...walls.map((under) => over(color("wall.selected"), under)), ...walls.map((under) => over(color("wall.field"), under))],
    图片上的玻璃底: [glass, over(color("wall.selected"), glass)],
  };
  for (const [ground, colors] of Object.entries(grounds)) {
    for (const text of ["text.primary", "text.body", "text.secondary", "text.tertiary", "status.waiting", "status.error"]) {
      for (const under of colors) atLeast(`${text} 在${ground} ${under} 上`, color(text), under, 4.5);
    }
  }
  for (const under of [color("surface.mine"), color("surface.mine-top")]) {
    for (const text of ["text.primary", "text.mine-secondary"]) atLeast(`${text} 在我的消息 ${under} 上`, color(text), under, 4.5);
  }
  atLeast("按钮上的字", color("accent.text"), color("accent.default"), 4.5);
  for (const under of [color("accent.tint"), card, ...walls]) atLeast(`accent.link 在 ${under} 上`, color("accent.link"), under, 4.5);
  for (const wall of walls) {
    if (dark) atLeast(`卡片对背景 ${wall}`, card, wall, 1.3);
    if (luminance(wall) >= luminance(card)) found.push(`${label}：背景 ${wall} 比卡片亮`);
  }
  return found;
}
