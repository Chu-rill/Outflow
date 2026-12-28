---
name: Outflow
description: A dense, exact record of every purchase, with notes that say what it means.
colors:
  paper: "#ffffff"
  paper-night: "#070f26"
  ink: "#0b1836"
  ink-night: "#eef2ff"
  muted: "#55607c"
  muted-night: "#a5b0cf"
  rule: "#dde2ee"
  rule-night: "#22305a"
  ledger-navy: "#0b1f4b"
  ledger-navy-night: "#0d1c45"
  signal-magenta: "#c80d53"
  signal-magenta-night: "#ff5b95"
  on-signal: "#ffffff"
  on-signal-night: "#070f26"
  wash: "#eef1f8"
  wash-night: "#14224b"
  bar-blue: "#1d438f"
  bar-blue-night: "#7fa4f5"
  band-text: "#cfdaf8"
  band-ghost-line: "#8fa8e6"
  band-ghost-label: "#b9c9f5"
typography:
  display:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "clamp(42px, 11vw, 64px)"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "tnum"
  headline:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.1
  title:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  caption:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  bar: "5px"
  control-inner: "9px"
  control: "10px"
  group: "12px"
  sheet: "18px"
  round: "50%"
spacing:
  hairline: "4px"
  tight: "10px"
  row: "12px"
  field: "14px"
  block: "16px"
  edge: "18px"
  section: "32px"
  column: "48px"
components:
  button-primary:
    backgroundColor: "{colors.signal-magenta}"
    textColor: "{colors.on-signal}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 18px"
    height: "44px"
  input:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "46px"
  segmented-control:
    backgroundColor: "{colors.wash}"
    rounded: "{rounded.group}"
    padding: "4px"
  segmented-control-selected:
    backgroundColor: "{colors.ledger-navy}"
    textColor: "{colors.on-signal}"
    rounded: "{rounded.control-inner}"
  header-band:
    backgroundColor: "{colors.ledger-navy}"
    textColor: "{colors.on-signal}"
  add-button:
    backgroundColor: "{colors.signal-magenta}"
    textColor: "{colors.on-signal}"
    rounded: "{rounded.round}"
    size: "58px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "22px"
---

# Design System: Outflow

## Overview

**Creative North Star: "The Annotated Ledger"**

Outflow is a book of record that someone has written notes in. The ledger part is the base: every purchase on one line, the merchant on the left and the amount on the right in tabular figures, separated by hairline rules, with no cards, no icons on rows and no decoration. The annotation part is what makes it worth opening: the month's total set large in the navy header, the running-total line compared against last month's ghost line, a plain sentence comparing this month with last ("$412.08 more than by this point in November"), and category bars ranked by size. Everything shown should either be data or say what the data means.

The density is deliberately high for a phone. Lists run tight (11–12px row padding), secondary facts are joined on one muted line ("Groceries · Neo Mastercard · Unconfirmed"), and the screen gives as many purchases as it can before scrolling. Insight is written as text in the interface's own plain voice, not shown as badges or scores. The interface follows the phone's light or dark setting, and the header band stays deep navy in both.

The palette has one hot colour. Magenta means "now" or "act here": the current tab, the main action, today's point on the chart, the biggest category. Everything else is navy, ink and quiet blue.

**Key Characteristics:**
- A deep-navy header band with the month total in large display numerals and a running-total chart.
- Flat lists of hairline-ruled rows with tabular figures aligned right.
- A single magenta signal colour, kept rare.
- Light and dark themes defined in pairs with CSS `light-dark()`, set by the device.
- Built for a phone first: a fixed bottom tab bar, a round add button, 44px minimum touch targets and safe-area padding.
- No motion on app screens; state changes are instant. The public welcome page has one authored moment: the example chart draws in once (1.6s ease-out, off under reduced motion), plus a 0.2s highlight when a ledger row is hovered.

## Colors

Navy and ink do the work. One magenta signal marks what matters now, and a quiet bar blue carries quantities.

Every surface colour is a light/dark pair, declared on `:root` with `light-dark()` and `color-scheme: light dark`. A `-night` key is the dark-theme half of its pair. The CSS custom property names are `--bg`, `--ink`, `--muted`, `--line`, `--band`, `--hot`, `--on-hot`, `--soft` and `--bar`.

### Primary
- **Signal Magenta** (`signal-magenta` / `signal-magenta-night`, `--hot`): the main button, the selected tab, the add button, focus rings, checkbox accent, the largest category bar, the current month's chart line and endpoint, and error text for now. On the navy band the chart always uses the night value, because the band is dark in both themes.
- **On Signal** (`on-signal` / `on-signal-night`, `--on-hot`): text and glyphs on magenta. White in light mode, near-black navy in dark mode, so contrast holds against the brighter night magenta.

### Secondary
- **Ledger Navy** (`ledger-navy` / `ledger-navy-night`, `--band`): the header band, the sign-in screen, the selected segment of a segmented control, and the browser theme colour. It is the identity surface and stays dark in both themes.
- **Bar Blue** (`bar-blue` / `bar-blue-night`, `--bar`): quantity bars (category breakdown). It shows magnitude without competing with the signal colour.

### Neutral
- **Paper** (`paper` / `paper-night`, `--bg`): page background, the tab bar and dialogs.
- **Ink** (`ink` / `ink-night`, `--ink`): all primary text. A blue-black, never pure black.
- **Muted Slate** (`muted` / `muted-night`, `--muted`): secondary lines, day headings and inactive tabs. Always 14px or smaller.
- **Hairline** (`rule` / `rule-night`, `--line`): 1px row dividers, input borders, the tab bar's top border and panel borders.
- **Wash** (`wash` / `wash-night`, `--soft`): input fields, secondary buttons and the segmented-control track.
- **Band Text** (`band-text`): secondary text on the navy band (the comparison sentence, chart day labels, sign-in hints).
- **Ghost Line** (`band-ghost-line`, `band-ghost-label`): last month's dashed comparison line on the chart, and its label.

### Named Rules
**The One Signal Rule.** Magenta means "now" or "act here" and nothing else. Use it for one main action per view, the current location, and the single most important data point. If a screen shows magenta in more than three places, one of them is wrong.

**The Night Band Rule.** The header band and sign-in screen stay Ledger Navy in both themes. Anything drawn on the band uses colours meant for a dark ground (white, Band Text, night magenta), whatever the device theme.

## Typography

**Display Font:** Red Hat Display (with system-ui, sans-serif), loaded at 700 only
**Body Font:** Red Hat Text (with system-ui, sans-serif), loaded at 400 and 600

**Character:** The two cuts belong to one family. Display gives the totals a confident, slightly geometric weight, and Text stays clear at small sizes on a phone. All figures that are compared use tabular numerals (`.num`), so amounts line up down a column.

### Hierarchy
- **Display** (700, `clamp(42px, 11vw, 64px)`, 1.1, tabular): the month total in the header band. One per screen. The sign-in wordmark uses the same face at 40px.
- **Headline** (Display 700, 21px, 1.1, 12px below): section heads such as "Where it went" and "Latest". The month name in the header is 19px.
- **Title** (Text 600, 17px): dialog and sub-section heads. Simple list items also use 17px at 400.
- **Body** (Text 400, 16px, 1.5): everything readable. Merchant names on rows use 600 and are cut off with an ellipsis on one line.
- **Label** (Text 600, 14px): form labels. Muted secondary lines and day headings use the same 14px at 400 in Muted Slate.
- **Caption** (Text 600, 13px): tab-bar labels. Chart axis labels are 13px at 400.

### Named Rules
**The Tabular Rule.** Any number that could be compared with another (amounts, totals, counts) is set with `font-variant-numeric: tabular-nums` and never wraps (`.num`). Amounts sit at the right edge of their row.

**The One Display Rule.** On app screens, Red Hat Display at display size appears once per screen, for the number that answers the screen's question. The welcome page is the exception: its headline (`clamp(42px, 6.2vw, 76px)`; `clamp(36px, 10.5vw, 44px)` under 760px) and closing line (up to 54px) are set in Display beside the example total, which is held to `clamp(36px, 9vw, 56px)` so the headline leads.

## Layout

There is one fluid column, capped at 1080px and centred, with side padding of `max(18px, 4vw)`. Content sections use an auto-fit grid (`.cols`) with a 310px minimum column, so a phone shows one column and a wide screen shows two or three side by side, with gaps of 34px between rows and 48px between columns. There are no breakpoints: the grid and `clamp()` handle resizing.

From the top, the screen is a full-width header band (padded for the iPhone safe area) holding the month switcher, the total, the comparison sentence and the chart. The page content follows, padded 26px top and bottom. A fixed tab bar sits at the bottom, and the body reserves `150px + safe-area` of padding so the last row clears the tab bar and the add button.

Spacing follows a loose 4px-based rhythm: 4 inside segmented controls, 10–12 between controls and in row padding, 14 between form fields, 16 for panel padding, 18 at the page edge, and 32 between major blocks. Lists rely on row padding and hairlines, not gaps.

Every interactive element is at least 44px tall. Inputs are 46px, and text inputs use 16px text so iOS does not zoom.

## Elevation & Depth

The system is flat. Depth comes from tone: the navy band against paper, wash fields against paper, and a dimmed backdrop behind dialogs (`#030817a8`). Hairline borders separate everything else. The one shadow sits on the floating add button, which is the only element above the page.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 4px 14px #0004`): the add button only.

### Named Rules
**The Flat Ledger Rule.** Rows, panels and sections never have shadows. A new surface separates itself with a hairline border (`rule`, 1px) or a wash fill. Only an element that floats over scrolling content gets the Float shadow.

## Shapes

Corners are softly rounded and consistent. Controls (buttons, inputs, the Google button) use 10px. Grouped containers (segmented-control tracks, bordered panels) use 12px, with 9px on the segments inside so the corners nest. Dialogs use 18px. Category bars are 9px-tall capsules (5px radius). Circular shapes are kept for the add button and the month arrows. Rows themselves have no shape: they are open lines split by hairlines.

Icons are 24px line drawings with a 2px stroke and round caps and joins, drawn in `currentColor`. They appear only in the tab bar and as in-field controls (the 22px show/hide-password eye).

## Components

### Buttons
Solid, compact and plain.
- **Shape:** gently rounded (10px), at least 44px tall, 600 weight, no border.
- **Primary:** Signal Magenta fill with On Signal text, 10px × 18px padding.
- **Secondary (`.alt`):** Wash fill with Ink text, for the second choice beside a primary.
- **Ghost (`.btn.ghost`, navy band only):** translucent white fill (`#ffffff1f`) with white text, for Sign in beside a magenta primary on the welcome page.
- **Text link (`.link`):** no fill, underlined, inherits colour.
- **Focus:** a 3px Signal Magenta outline, 2px offset, on every focusable element.
- **Disabled:** 40% opacity.
- **No hover or press states.** It's touch-first, so states are focus and disabled only.

### Segmented Control (`.choice`)
- **Style:** a Wash track (12px radius, 4px padding) holding two equal segments.
- **Selected:** a Ledger Navy segment (9px radius) with white 600 text, using `aria-pressed`.

### Cards / Containers
- **Panel:** a 1px hairline border, 12px radius, 16px padding and no fill. Used for grouped setup content such as the phone connection steps.
- **Item:** an open block with 16px vertical padding and a hairline bottom border.
- There are no filled or raised cards.

### Inputs / Fields
- **Style:** Wash fill, 1px hairline border, 10px radius, 46px tall, 14px side padding, 16px text.
- **Labels:** stacked above, 14px at 600, 4px gap. The field's own text is 400.
- **Checkbox (`.check`):** 22px box with a Signal Magenta accent, in a 44px-tall row.
- **Focus:** the global magenta focus ring.
- **Password (`.reveal`):** a 48px eye button inside the right end of the field, Muted Slate, turning Ink with a slash while the password is shown. It keeps the field focused when tapped, so the phone keyboard stays up.
- **Error:** the message sits above the form in Signal Magenta (`.error`). Fields don't get an error style.

### Insight Note (signature)
The annotation unit. One sentence at 17px Body (`text-wrap: pretty`) with real figures, then a muted 14px evidence line in tabular figures ("Dec $650 · usual $0 · median of 12 months"), and a hairline below. It is a full-width button when it opens something (Activity filtered, a purchase, or the note on Insights), and plain text otherwise. Trend notes add a 32px strip of 12 monthly Bar Blue bars: the earlier 6 at 45% opacity and the recent 6 solid, so the comparison in the sentence is visible, with the first and last month labelled. No icon, label or accent colour.

**Advice from Claude** (second section on Insights) shows pasted advice as Insight Notes without an evidence line, then a muted "Pasted from Claude on Dec 27" line with Replace and Remove text buttons. With nothing saved it shows one muted instruction, a primary "Copy for Claude" and a secondary "Paste Claude's reply" button. Pasting opens a textarea (Wash fill, hairline border, 10px radius, 16px text) with Save and Cancel.

On Home, one Insight Note sits under its own "Worth a look" heading above the category bars, capped at 70ch. On Insights, notes are grouped under "This month", "Out of the ordinary", "Worth trying" and "Over time", three to a section, with a muted "Show all N" text button.

### Navigation
- **Tab bar:** fixed to the bottom on Paper with a hairline top border, padded for the safe area. Five equal tabs (up to 150px wide each), each a 24px line icon over a 13px/600 label.
- **States:** inactive tabs are Muted Slate. The active tab (`aria-current`) is Signal Magenta.
- **Month switcher:** in the header band, the month name at 19px between two 44px round arrow buttons on a translucent white fill (`#ffffff1f`).

### Transaction Row (signature)
The basic unit of the ledger: a full-width button with the merchant (600, one line) above a muted line of "category · card · Unconfirmed", and the signed amount in tabular figures on the right, with an 11px vertical rhythm and a hairline below. Rows are grouped under muted day headings in Activity.

### Category Bar (signature)
A full-width button with the category name and amount on one line, and a 9px capsule bar beneath it. Its width is the share of the largest category. The top category's bar is Signal Magenta and the rest are Bar Blue. Tapping it filters Activity.

### Month Header with Running Chart (signature)
The navy band: the month switcher, the Display total, a Band Text sentence comparing this month with the previous one, and a 170px-tall SVG chart. The chart draws this month's running total as a 3.5px Signal Magenta (night) line ending in a 5.5px dot, last month as a 2px dashed Ghost Line with a short month label, a faint baseline (`#ffffff40`), and day ticks at 1, 10, 20 and 30. For the current month from day 5 on, a dashed projection (2.5px, night magenta at 60%, 2/5 dash, round caps) continues from today's dot to the projected month-end total, labelled "≈ $4,150" in 600 pale pink (`#ffd1e1`) at the right edge. The label moves below its line when it would collide with last month's.

### Margin Note (welcome page)
A ledger row paired with a note in a right-hand column (360px, 72px gap), joined by a 48px hairline: muted at 50% at rest, so six of them never add up to a second signal, turning solid Signal Magenta when the row is hovered. The row's muted line starts with its date ("Dec 27 · Eating out · Neo Mastercard") and rows run newest first, like a statement. The note is 15px Body with a 14px muted second line. Under 760px the note drops below its row behind a 20px leader, and the row's hairline moves below the note. In the welcome band, one note (the month's lead insight and its evidence line) hangs under the example chart behind a solid 20px night-magenta leader.

### Chart Switch and Home Chart Views
A four-way segmented control on the navy band (translucent white track `#ffffff14`, selected segment `#ffffff26` with white 600 text, max 440px) chooses Home's chart: **Running** (the running-total chart above), **Daily** (a bar per day; today in band magenta; last month's daily average as a 1.5px dashed reference line with its name and number; one day far above the rest is cut short by two diagonal breaks with its amount above it), **Categories** (top five plus "Everything else" as 10px capsule bars, each with a 2px Ghost Line tick at last month's amount by the same day; hovering a row writes its figures in the key line), and **Months** (12 monthly totals; the current month in band magenta with its projection as a dashed outline and "≈ $X" label). The choice is stored on the device. Every view keeps the 170px frame so switching never moves the page.

Band chart colours were checked with the dataviz validator against Ledger Navy: band magenta `#f94f8a` for "now" and band blue `#7398ef` for every other bar pass lightness, contrast and colour-blind separation. Bars are at most 24px wide with a 4px rounded end and a square foot. Each view has a hover readout (value first, label after) that the arrow keys also drive when the chart is focused, and a visually hidden table with the same figures.

### Add Button
A 58px Signal Magenta circle with a "+" sign, fixed above the tab bar at the bottom-right, with the Float shadow.

### Dialog
A Paper sheet with an 18px radius and 22px padding, `min(420px, 100vw − 32px)` wide, over a dark navy backdrop. It holds the transaction form.

## Do's and Don'ts

### Do:
- **Do** put each fact on one line with its number right-aligned in tabular figures, and join secondary facts with " · " on one muted 14px line.
- **Do** write insight as a plain sentence that uses the real figures ("$412.08 more than by this point in November"), in the band or under a section head, set in Body or Band Text.
- **Do** compare against something (last month, the same point last month, the top category) whenever a total is shown. A number on its own is only half the annotation.
- **Do** keep Signal Magenta for the one current or most important thing in a view, and use Bar Blue for every other quantity.
- **Do** define every new colour as a `light-dark()` pair on `:root`, and check it on both Paper and the navy band.
- **Do** round projections and estimates to whole dollars ("about $4,150") and keep exact cents for recorded amounts.
- **Do** keep every interactive element at least 44px tall and every text input at 16px text.

### Don't:
- **Don't** add shadows to rows, panels or sections. Use a hairline or a Wash fill (The Flat Ledger Rule).
- **Don't** use Signal Magenta for decoration, headings or a second competing action on the same view.
- **Don't** let an amount wrap or use proportional figures.
- **Don't** wrap list rows in filled or raised cards. Rows are open lines split by hairlines.
- **Don't** introduce Red Hat Display at weights other than 700, or Red Hat Text beyond 400/600, without loading them.
- **Don't** add icons to transaction rows or section heads. Icons are for the tab bar and in-field controls only.
