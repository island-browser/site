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
  content. Text has no shadow or halo: a browser that darkens pages by force keeps a paper-coloured
  shadow light, which turns it into a glow.
- Motion is only fade and translate, and always reduced-motion safe.
- One exception, and only on the home page: the sample research
  (`components/home/agent-flight/`) zooms its camera over a drawn chart and then turns into the
  browser: the outline of an Island window draws itself around the chart, its side panel headed with
  the research's name, and the six pages read gather where the report's cover will be and fly from
  there into the panel, one at a time and each quicker, as tab rows under their branches. As each
  lands, its line and source are written into the report in the page area. A flat drawing of the
  island (cobalt, vermilion, black and paper) is drawn as the report's cover last. A window under
  620px wide has no side panel; six marks with their branch letters stand for the tabs, right over a
  report whose cover leads, and the two sit together in the middle of the window. There is no
  photograph on the stage. It waits on its written plan, plays once, has Pause and Replay, holds off
  screen and in a hidden tab, and shows only its last frame when motion is reduced or script is off.
  Its stage is a picture, not interface: it has its own palette (`palette.module.css`), one for each
  theme: light paper on a pale sea, or in the dark theme lighter cards on a warm ink sea, with the
  cover's drawing kept strong in both. Text in it is at least 4.5:1.
- The same stage opens the home page as an intro (`components/home/intro/`): a shorter cut over the
  whole window, behind a loader that draws the island's contour. It ends on the window with its
  report, and the page grows out of it in 1.4 s. The window's page area widens into the page card and
  hands the report over to the page in space: the report stays solid and leaves up through the card's
  top, and the page follows it up from below on the same curve, solid within 150 ms, so the card is
  never empty and no line of one lies on a line of the other. The side panel widens into the site's,
  the tab rows give way to the site's rows, the field's frame lights and its placeholder types
  itself in once, without taking the focus. It plays on every full load of the home page, reloads
  included, and nothing is stored about it; never with reduced motion, Save-Data, a window under
  480px high, a link to a part of the page, a client-side return or back and forward. The loader
  is a paced number that never stands still or jumps and waits out a slow network; its contour then travels onto the
  chart's own as the film begins, in 900ms. Scrolling, swiping up or the down keys only play the
  film faster (1x to 6x, eased, never backwards, never cut), and a quiet line at the bottom says so
  for 4s. Skip and Esc grow the page from a sheet of paper in the middle in under 0.6 s
  (a plain fade if the page's scripts are not there yet, at once with reduced motion). Where it was
  shown, the sample lower on the page waits to be asked. An address with `?intro`, which the sample's
  "Watch the intro" button loads, outweighs reduced motion and Save-Data.
