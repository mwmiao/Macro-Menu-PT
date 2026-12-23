---
name: Macro Meals
description: A Portuguese snack-bar ice-cream board, with calories where the price used to be.
colors:
  board-blue: "#0967c9"
  board-blue-deep: "#07529f"
  board-text: "#ffffff"
  board-text-soft: "#e6f1fd"
  disc-yellow: "#ffd91a"
  action-red: "#d3261d"
  ink-navy: "#0b1f4b"
  panel-white: "#ffffff"
  panel-tint: "#edf4fc"
  panel-tint-deep: "#d9e7f6"
  muted: "#43557c"
  link-blue: "#0857ab"
  macro-fat: "#f0a500"
  macro-carbs: "#3f7fd0"
typography:
  display:
    fontFamily: "'Bagel Fat One', 'Mona Sans', system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.1
  body:
    fontFamily: "'Mona Sans', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "'Mona Sans', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
rounded:
  control: "12px"
  meal-bar: "18px"
  sheet: "22px"
  round: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "28px"
components:
  calorie-disc:
    backgroundColor: "{colors.disc-yellow}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.round}"
    size: "66px"
  button-primary:
    backgroundColor: "{colors.action-red}"
    textColor: "{colors.board-text}"
    rounded: "{rounded.control}"
    padding: "9px 18px"
  button-secondary:
    backgroundColor: "{colors.panel-tint-deep}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.control}"
    padding: "9px 18px"
  restaurant-pill:
    backgroundColor: "{colors.board-blue-deep}"
    textColor: "{colors.board-text}"
    rounded: "22px"
    height: "44px"
  restaurant-pill-selected:
    backgroundColor: "{colors.panel-white}"
    textColor: "{colors.ink-navy}"
  meal-bar:
    backgroundColor: "{colors.panel-white}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.meal-bar}"
    padding: "8px"
---

## Overview

The board outside a Portuguese snack-bar: point at the picture, read the number. Food photos sit straight
on the coloured board, calories are printed on discs, and the meal you are building is a white slip at your
thumb. It is used standing at a counter, on a phone, in a bright room, so size and contrast beat decoration.

## Colors

Values above are the default skin, `azulejo`. The other four (`dark`, `light`, `locker`, `nata`) override the
same tokens at the top of `css/styles.css`; components never name a colour themselves.

- **Board** (`--board`, `--board-2`): the page and anything resting on it.
- **Disc** (`--disc`): calories, and the best value in a comparison. Nothing else.
- **Action** (`--act`): acting on your meal: Order, Add, and an item already added.
- **Panel** (`--panel*`): the meal, sheets and the tour.
- **Macros** (`--mp`, `--mf`, `--mc`): protein, fat, carbs. Always beside a written label.

## Typography

Bagel Fat One for the name, titles and big numbers. Mona Sans for everything else, separated by weight
(550–850) rather than by more sizes. Text is never below 12px, and running text is 14px or more.

## Layout

- Phone: two columns of food, one row of filters, meal bar and navigation at the bottom.
- 560px: columns fill the width. 960px: categories move to a left column and navigation to the header.
- 1280px: the meal becomes an always-open right column and the meal bar goes away.

## Elevation & Depth

The board is flat. Only cut-out food, the meal bar and panels cast a soft, offset shadow. Cards have no box.

## Shapes

Circles are for calories and for +. Restaurants are pills. Controls use 12px corners, panels 22px.

## Components

- **Food card**: photo, disc over its top right, name flowing around the + button, protein, grade, fat and carbs.
- **+ button**: turns into a tick, then a count. Adding sends the disc flying into the meal bar and the total
  counts up. This is the one authored animation; reduced motion turns it off.
- **Grade**: a letter, filled for S, A and B, outlined for C, D and F, so it never relies on colour.
- **Full-frame photos** (`bleed`) keep their rounded rectangle, and the heart sits on a patch of board.
- **No photo**: a drawn category icon on a darker circle.

## Do's and Don'ts

- Do keep touch targets at 44px. Small badges extend theirs invisibly.
- Do add a skin by overriding tokens, then check text contrast (4.5:1, or 3:1 for large text).
- Don't put food in white cards.
- Don't use red for decoration or errors on the board.
- Don't put a small label above a heading, and don't use emoji as icons.
