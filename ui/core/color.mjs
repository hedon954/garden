/** Deterministic SSR/browser color subset. Never accepts declarations, URLs, variables or arbitrary CSS. */
const NAMES = new Set("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor".split(" "));
const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/u;
export function isColor(value) {
  if (typeof value !== "string" || value.length > 160) return false;
  const text = value.trim().toLowerCase();
  if (NAMES.has(text) || /^#(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})$/u.test(text)) return true;
  const match = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)$/u.exec(text);
  if (!match) return false;
  const body = match[2].trim();
  let channels, alpha;
  if (body.includes(",")) {
    if (body.includes("/")) return false;
    const parts = body.split(",").map(s => s.trim());
    if (parts.length !== 3 && parts.length !== 4) return false;
    channels = parts.slice(0, 3); alpha = parts[3];
  } else {
    const parts = body.split("/");
    if (parts.length > 2) return false;
    channels = parts[0].trim().split(/\s+/u); alpha = parts[1]?.trim();
  }
  if (channels.length !== 3) return false;
  const inRange = (s, max) => number.test(s) && Number.parseFloat(s) >= 0 && Number.parseFloat(s) <= (s.endsWith("%") ? 100 : max);
  if (alpha !== undefined && !inRange(alpha, 1)) return false;
  if (match[1].startsWith("rgb")) return channels.every(s => inRange(s, 255)) && (channels.every(s=>s.endsWith("%")) || channels.every(s=>!s.endsWith("%")));
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:deg)?$/u.test(channels[0]) && channels.slice(1).every(s=>s.endsWith("%") && inRange(s,100));
}

/** CSS named colors accepted by `isColor`, except the two non-fills. */
const NAMED_HEX = Object.fromEntries("aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32".split(" ").map((item) => [item.slice(0, item.indexOf(":")), item.slice(item.indexOf(":") + 1)]));
export const COLOR_NAMES = NAMES;
const INK_ON_LIGHT = "#1b1a18";
const INK_ON_DARK = "#eeece7";
const OPAQUE = 0.85;

function channelByte(token, max) {
  const value = Number.parseFloat(token);
  return token.endsWith("%") ? (value / 100) * max : value;
}

function alphaByte(token) {
  if (token === undefined) return 1;
  const value = Number.parseFloat(token);
  return token.endsWith("%") ? value / 100 : value;
}

/** Opaque sRGB fill, or null when the theme is meant to show through. */
function opaqueRgb(value) {
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (!text || text === "transparent" || text === "currentcolor") return null;
  const named = NAMED_HEX[text];
  if (named) return [Number.parseInt(named.slice(0, 2), 16), Number.parseInt(named.slice(2, 4), 16), Number.parseInt(named.slice(4, 6), 16)];
  const hex = /^#([a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/u.exec(text);
  if (hex) {
    const raw = hex[1];
    const full = raw.length <= 4 ? [...raw].map((digit) => digit + digit).join("") : raw;
    const rgb = [0, 2, 4].map((index) => Number.parseInt(full.slice(index, index + 2), 16));
    const alpha = full.length === 8 ? Number.parseInt(full.slice(6, 8), 16) / 255 : 1;
    return alpha >= OPAQUE ? rgb : null;
  }
  const match = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)$/u.exec(text);
  if (!match || !isColor(text)) return null;
  const body = match[2].trim();
  let channels, alphaToken;
  if (body.includes(",")) {
    const parts = body.split(",").map((part) => part.trim());
    channels = parts.slice(0, 3);
    alphaToken = parts[3];
  } else {
    const parts = body.split("/");
    channels = parts[0].trim().split(/\s+/u);
    alphaToken = parts[1]?.trim();
  }
  if (alphaByte(alphaToken) < OPAQUE) return null;
  if (match[1].startsWith("rgb")) return channels.map((part) => channelByte(part, 255));
  const hue = Number.parseFloat(channels[0]);
  const saturation = Number.parseFloat(channels[1]) / 100;
  const light = Number.parseFloat(channels[2]) / 100;
  const chroma = saturation * Math.min(light, 1 - light);
  const hueChannel = (offset) => {
    const k = ((offset + hue / 30) % 12 + 12) % 12;
    return light - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [0, 8, 4].map((offset) => Math.round(hueChannel(offset) * 255));
}

function luminance(rgb) {
  const linear = (byte) => {
    const channel = byte / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const [red, green, blue] = rgb.map(linear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Foreground for an opaque literal fill. Theme ink is the wrong default:
 * dark mode's `--ink` is light, so it disappears on a light pastel.
 * Translucent fills, `transparent`, and theme-relative values (var, color-mix)
 * return "" so the surrounding theme color stays.
 */
export function contrastingForeground(value) {
  const rgb = opaqueRgb(value);
  if (!rgb) return "";
  return luminance(rgb) > 0.179 ? INK_ON_LIGHT : INK_ON_DARK;
}

export function colorStyles(color, backgroundColor) {
  const explicit = isColor(color) ? color.trim() : "";
  const background = isColor(backgroundColor) ? backgroundColor.trim() : "";
  const foreground = explicit || contrastingForeground(background);
  return {
    ...(foreground ? { "--compose-color": foreground, color: foreground } : {}),
    ...(background ? { "--compose-background": background, backgroundColor: background } : {}),
  };
}
