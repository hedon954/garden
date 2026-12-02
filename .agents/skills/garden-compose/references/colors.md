# Text/background colors · 文字与背景色

`color` sets foreground; `backgroundColor` sets background. Omission keeps the theme. Text inherits down the subtree; backgrounds do not inherit. Explicit child foreground overrides its parent's custom foreground.

Theme surfaces use `background` (`surface`, `surface-accent`, `surface-tip`, `surface-muted`, `paper`, `well`, `transparent`) and `tone`. Those follow `data-theme`, so the same diagram stays readable in dark mode.

Literal colors do not follow the theme. Dark mode's `--ink` is light (`#eeece7`). An opaque light fill such as `#e7f6f2` or `#eaf3ff` with no `color` paints that light ink on the pastel, and the words disappear. Rendering then pairs the opaque fill with a contrasting foreground (dark ink on a light fill, light ink on a dark fill). The fill itself stays a fixed sticker. Translucent fills and `transparent` keep the theme ink, because the page shows through. `var()` and `color-mix()` are not literal fills; do not expect the pairing step to rewrite them.

For a diagram that should belong to both themes, do not hard-code a light hex fill. In an HTML or `<svg>` island, mix the hue into the page: `background: color-mix(in srgb, #3aa89a 16%, var(--paper))` and `color: var(--ink)` (or `fill="color-mix(in srgb, var(--ink) 11%, var(--paper))"` / `fill="var(--ink)"` in SVG), or `color: color-mix(in srgb, #e39a3c 50%, var(--ink))` when the hue itself is the text. Keep at least half the mix on `--ink`; a higher hue share fades in light mode. Inside a card with an opaque custom `backgroundColor`, `<text tone="muted">` automatically keeps muted contrast (`color-mix(in srgb, var(--compose-color) 62%, transparent)`) instead of turning full-contrast solid ink. Check the dark theme. A passing light screenshot does not prove the words are visible.

Accepted literals: supported named CSS colors, `transparent`, hex 3/4/6/8 digits, valid rgb/rgba and hsl/hsla (including alpha). Examples: `#17324d`, `#17324d80`, `rgba(219,234,254,.5)`, `transparent`.

Static supported tags: box/card/row/stack/columns/grid/grid-item/pill/band/group/field/header/footer/figure/title/text/caption/label/prose/badge/kpi/stat/list/table/tr/th/td/thead/tbody. Play supported components: stack/columns/card/caption/badge/stat/table. This is not a promise that every static tag works in Play.

禁止 arbitrary `style`, CSS declarations, semicolons/injection, `url()`, `var()`, CSS functions outside the validator. Do not generalize this to every modern CSS color syntax. Validation is color-only, not a stylesheet escape hatch. 背景色与设计 token `background` 不同；无必要时保留主题 token。

Chart `palette="series|categorical"` and series `tone` remain chart-specific. Custom surface/text colors do not introduce arbitrary series fill/stroke props, nor change the palette contract. Pairing covers opaque hex, rgb/hsl, and named colors only. Transparent backgrounds reveal the surrounding theme.
