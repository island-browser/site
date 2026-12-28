# The site's design

The look is "Paper", chosen by the owner: near-white paper, black ink, hairline rules, fine contour
lines like a chart's, and one vermilion for actions. The dark theme is the same in warm ink. The
layout is still the browser's: a side panel and the page on a card. Radii, spacing and motion follow
Island's `design-tokens` block. The app icon and the mark keep their own colors.

## Colors

The block below is the source of the color variables in `app/globals.css`. Change both together and
run `npm run check:tokens`: it fails when they differ, or when text drops under 4.5:1.

```design-tokens-site
{
  "contract": "island-site-look",
  "version": 1,
  "colors": {
    "light": {
      "background": "#EFEEE8",
      "surface": "#FBFBF7",
      "surface_2": "#EFEEE8",
      "fill": "#E6E4DB",
      "text": "#12110F",
      "text_2": "#4F4D47",
      "text_3": "#66635A",
      "border": "#DBD9D0",
      "border_strong": "#B5B2A6",
      "accent": "#C2330F",
      "selection": "#C2330F",
      "accent_soft": "#FBE3DA",
      "accent_text": "#9E2A0C",
      "warning_bg": "#FFF8E6",
      "warning_border": "#F5D38A",
      "warning_text": "#6A4A00",
      "success": "#1D7534",
      "danger": "#B00020",
      "segment_selected": "#FFFFFF",
      "branch_a": "#12110F",
      "branch_b": "#1C44BE",
      "branch_c": "#C2330F",
      "branch_d": "#75560A",
      "contour": "#12110F",
      "layer_1": "#E3E1D8",
      "layer_2": "#F3F2ED",
      "segment_outline": "#C9C6BA"
    },
    "dark": {
      "background": "#0F0E0C",
      "surface": "#191815",
      "surface_2": "#0F0E0C",
      "fill": "#2A2823",
      "text": "#F5F3EC",
      "text_2": "#BFBBAF",
      "text_3": "#98948A",
      "border": "#33312B",
      "border_strong": "#4E4B42",
      "accent": "#FF7A52",
      "selection": "#B8340F",
      "accent_soft": "#3D1D12",
      "accent_text": "#FFB59C",
      "warning_bg": "#3A2E12",
      "warning_border": "#6B5420",
      "warning_text": "#FFD60A",
      "success": "#30D158",
      "danger": "#FF6961",
      "segment_selected": "#35332C",
      "branch_a": "#F5F3EC",
      "branch_b": "#8FA8FF",
      "branch_c": "#FF7A52",
      "branch_d": "#E0B84A",
      "contour": "#F5F3EC",
      "layer_1": "#26241F",
      "layer_2": "#201E1A",
      "segment_outline": "#5A564B"
    }
  }
}
```

## Rules

- `background` and `surface_2` are the desk, `surface` is the sheet on it. The accent marks actions,
  links and focus; the selected row is a lighter slip with a hairline (`segment_selected`,
  `segment_outline`).
- No gradients. The icon itself is an image and keeps its own shading.
- Contour lines (`contour`) sit only in the two upper corners of a page, at about 10% opacity, behind all
  content. Text that opens a page keeps a halo of `surface` so the lines stay off its letters.
- Motion is only fade and translate, and always reduced-motion safe.
- One exception, and only on the home page: the sample research
  (`components/home/agent-flight/`) zooms its camera over a drawn chart and ends on the report, a
  sheet of paper in the middle of the stage with a flat drawing of the island (cobalt, vermilion,
  black and paper) as its cover. There is no photograph on the stage. It waits on its written plan,
  plays once, has Pause and Replay, holds off screen and in a hidden tab, and shows only
  its last frame when motion is reduced or script is off. Its stage is a picture, not interface: it has its own
  palette (`palette.module.css`), the same in both themes.
- The same stage opens the home page as an intro (`components/home/intro/`): a shorter cut over the
  whole window, behind a loader that draws the island's contour. It ends on the report, and the page
  grows out of it in 1.2 s: the report's box widens into the page card, the paper turns into the
  page's surface (dark in the dark theme), the side panel moves a short way in with a fade, the
  headline, text and field rise, the field's frame lights and its placeholder types itself in once,
  without taking the focus. It shows once per browser session, never with reduced motion, Save-Data,
  a window under 480px high, a link to a part of the page or a return through history. Skip, Esc or
  a scroll down grow the page from a sheet of paper in the middle in 0.5 s (a plain fade if the
  page's scripts are not there yet, at once with reduced motion). An address with `?intro` asks for
  it, and that outweighs the session, reduced motion and Save-Data.
