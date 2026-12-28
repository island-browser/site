# The site's design

The look comes from the app icon (`resources/brand/app-icon.svg` in `island-browser/island`): sea
water around the page, a sand-white page, forest green for actions, sea lines and paper layers.
The layout is still the browser's: a side panel and the page on a card. Radii, spacing and motion
follow Island's `design-tokens` block.

## Colors

The block below is the source of the color variables in `app/globals.css`. Change both together and
run `npm run check:tokens`: it fails when they differ, or when text drops under 4.5:1.

```design-tokens-site
{
  "contract": "island-site-look",
  "version": 1,
  "colors": {
    "light": {
      "background": "#DDF4EE",
      "surface": "#FDFBF2",
      "surface_2": "#D3EEE6",
      "fill": "#E7F0E2",
      "text": "#12302F",
      "text_2": "#3F5C59",
      "text_3": "#5B736F",
      "border": "#D5E5D8",
      "border_strong": "#B9D5C8",
      "accent": "#1F6B52",
      "selection": "#1F6B52",
      "accent_soft": "#D5ECD6",
      "accent_text": "#1F5F49",
      "warning_bg": "#FFF8E6",
      "warning_border": "#F5D38A",
      "warning_text": "#6A4A00",
      "success": "#1D7534",
      "danger": "#C40013",
      "segment_selected": "#F4EDCB",
      "branch_a": "#1F6B52",
      "branch_b": "#23708C",
      "branch_c": "#8F5415",
      "branch_d": "#5C6B22",
      "contour": "#2F9E91",
      "layer_1": "#C4EADF",
      "layer_2": "#F4EDCB",
      "segment_outline": "transparent"
    },
    "dark": {
      "background": "#0C2A2E",
      "surface": "#102529",
      "surface_2": "#0C2A2E",
      "fill": "#1B3D40",
      "text": "#F2FBF9",
      "text_2": "#B9D3CF",
      "text_3": "#8AACA7",
      "border": "#214246",
      "border_strong": "#2F5A5C",
      "accent": "#8DC58B",
      "selection": "#2E7D62",
      "accent_soft": "#1E4A3C",
      "accent_text": "#B9EBB2",
      "warning_bg": "#3A2E12",
      "warning_border": "#6B5420",
      "warning_text": "#FFD60A",
      "success": "#30D158",
      "danger": "#FF6961",
      "segment_selected": "#1F4A44",
      "branch_a": "#8DC58B",
      "branch_b": "#4FD1C5",
      "branch_c": "#E6C877",
      "branch_d": "#C4EADF",
      "contour": "#4FD1C5",
      "layer_1": "#14353A",
      "layer_2": "#245F4F",
      "segment_outline": "#2F6A5C"
    }
  }
}
```

## Rules

- `background` and `surface_2` are water, `surface` is the page, `layer_2` is sand. The accent marks
  actions, links and focus; the selected row is sand (light) or deep water (dark).
- No gradients. The icon itself is an image and keeps its own shading.
- Sea lines (`contour`) sit only in the two upper corners of a page, under 20% opacity, behind all
  content. Text that opens a page keeps a halo of `surface` so the lines stay off its letters.
- The sand strip is used once, under the home page's first screen.
- Motion is only fade and translate, and always reduced-motion safe.
- One exception, and only on the home page: the sample research
  (`components/home/agent-flight/`) zooms its camera over a drawn chart and ends on a picture of the
  island. It plays once, has Pause and Replay, holds off screen and in a hidden tab, and shows only
  its last frame when motion is reduced or script is off. Its stage is a picture, not interface: it has its own
  palette (`palette.module.css`), the same in both themes.
- The same stage opens the home page as an intro (`components/home/intro/`): a shorter cut over the
  whole window, behind a loader that draws the island's contour. It ends with "Your agent's browser,
  too." in white on the open sea beside the island (under it in an upright window), with no veil over
  the picture, and the layer lifts away. It shows once per browser session, never with reduced motion,
  Save-Data, a window under 480px high, a link to a part of the page or a return through history, and
  Skip, Esc or a scroll down end it.
