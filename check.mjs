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
export function problems(label, _dark, color) {
  const found = [];
  const atLeast = (name, text, under, least) => {
    const ratio = contrast(text, under);
    if (ratio < least) found.push(`${label}：${name} 只有 ${ratio.toFixed(2)}，要 ${least}`);
  };
  const corners = ["base", "top-left", "top-right", "bottom-right"].map((name) => color(`wall.${name}`));
  const walls = [...corners, ...corners.map((under) => over(color("wall.glow"), under))];
  const sides = [...corners.map((under) => over(color("wall.side"), under)), color("wall.panel")];
  const raised = color("surface.raised");
  // 卡片是半透明的，按它盖在背景每一处的结果算。
  const cards = walls.map((wall) => over(color("surface.card"), wall));
  // 输入框未聚焦时也要能辨认。按所在容器合成半透明底，再核对文字和占位符。
  const withTop = (unders, token) => [...unders, ...unders.map((under) => over(color(token), under))];
  const options = [color("surface.field"), color("surface.code"), ...cards];
  for (const [token, backgrounds, texts = ["text.primary", "text.body", "text.secondary", "text.tertiary"]] of [
    ["surface.input", [...cards, raised, color("surface.sunken"), color("surface.code"), color("surface.block")]],
    ["surface.input-popover", [color("surface.popover")]],
    ["wall.input", sides],
    // 页面上的 Domo 名称和提问卡的自填项用正文色做提示，选中选项后底色会再变一次。
    ["surface.input", [...walls, ...withTop(options, "surface.selected")], ["text.primary", "text.body"]],
  ]) {
    for (const base of backgrounds) {
      const fill = over(color(token), base);
      atLeast(`${token} 对底色 ${base}`, fill, base, 1.2);
      for (const text of texts) {
        atLeast(`${text} 在 ${token} ${fill} 上`, color(text), fill, 4.5);
      }
    }
  }
  const grounds = {
    卡片: [...withTop([...cards, raised], "surface.selected"), color("surface.field"), color("surface.code"), color("surface.popover")],
    背景: [...withTop(walls, "wall.selected"), ...walls.map((under) => over(color("wall.field"), under))],
    侧栏: [...withTop(sides, "wall.selected"), ...sides.map((under) => over(color("wall.field"), under))],
    不显示卡片时: [...walls.map((under) => over(color("wall.veil"), under)), color("surface.block")],
  };
  for (const [ground, colors] of Object.entries(grounds)) {
    for (const text of ["text.primary", "text.body", "text.secondary", "text.tertiary", "status.waiting", "status.error"]) {
      for (const under of colors) atLeast(`${text} 在${ground} ${under} 上`, color(text), under, 4.5);
    }
  }
  const mines = walls.flatMap((wall) => [over(color("surface.mine"), wall), over(color("surface.mine-top"), wall)]);
  const mineBorder = color("border.mine");
  if (mineBorder.length > 7 && parseInt(mineBorder.slice(7), 16) === 0) found.push(`${label}：我的消息细边不能全透明`);
  for (const under of mines) {
    for (const text of ["text.primary", "text.mine-secondary"]) atLeast(`${text} 在我的消息 ${under} 上`, color(text), under, 4.5);
    atLeast(`accent.link 在我的消息 ${under} 上`, color("accent.link"), under, 3.5);
    atLeast(`accent.default 对我的消息 ${under}`, color("accent.default"), under, 2.0);
  }
  // 强调色按钮优先保证视觉通透，白字按防失真底线 2.2:1 校验；链接在卡片和淡底上保持可读。
  atLeast("按钮上的字", color("accent.text"), color("accent.default"), 2.2);
  for (const under of [raised, ...cards]) atLeast(`accent.link 在 ${under} 上`, color("accent.link"), under, 3.8);
  atLeast(`accent.link 在 ${color("accent.tint")} 上`, color("accent.link"), color("accent.tint"), 3.5);
  for (const under of [...walls, ...sides]) atLeast(`accent.link 在 ${under} 上`, color("accent.link"), under, 2.9);
  walls.forEach((wall, i) => {
    if (luminance(wall) >= luminance(cards[i])) found.push(`${label}：背景 ${wall} 比卡片亮`);
  });
  corners.forEach((wall, i) => {
    if (luminance(sides[i]) >= luminance(wall)) found.push(`${label}：侧栏 ${sides[i]} 不比对话区 ${wall} 暗`);
  });
  return found;
}
