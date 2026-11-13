# Design rules

One page that every app built on this kit follows. If a rule here and a screen disagree, the screen is wrong.

## Privacy

- **This computer only.** The server listens on 127.0.0.1 and nowhere else. It answers GET requests only.
- **Vaults are opened read-only.** An app never writes to a vault. What it works out for itself goes in its own cache folder, outside the vault.
- **Nothing leaves the computer unless a person switches it on.** Today there is one such switch: street-map images, fetched from OpenStreetMap through the local server and kept in the app's cache. It is off until someone turns it on, and the screen says what is sent (which map squares were asked for).
- **No personal data in a repository.** Not in code, tests, fixtures, screenshots or commit messages. Anything about a person lives in the vault. The gallery uses made-up data.
- **Files are served guardedly.** Only the kinds of file an app names, and only from inside the folder it names.

## Wording

- **Plain names.** Call a thing what the person looking at it would call it. No table names, file names or internal terms on screen, except in the table browser, which shows a vault as it is.
- **No jargon.** If a term needs explaining, use other words.
- **Say how certain a figure is.** A screen says whether something was measured, written in a document, said by the person, or worked out from other facts. A date that is only roughly known is marked as such. An average says what it is an average of and over how long.
- **Facts, not commentary.** Data screens show what is recorded. They do not explain where it came from in sentences or judge whether it is good.
- **Nothing made up.** A chart draws what was recorded. Lines stop where readings are missing; they are not smoothed across a gap or rounded into curves.

## Colour

- **Colours are roles**, defined in `styles/tokens.css`. A screen never writes a colour value of its own; an app adds roles for its own subject in its own file.
- **Daylight and Night are each chosen**, not one inverted from the other. Every token has a value picked for each.
- **Eight series colours**, `--s1` to `--s8`, chosen to stay apart for people with colour-blindness in both themes. Check that again before changing one. A ninth series is never a new colour: fold it into "Other" or use a second chart.
- **Status colours are reserved.** Good, warning and bad (`--ok`, `--warn`, `--bad`) are never used for a series.
- **Never colour alone.** Anything outside its range pairs the colour with ▲ or ▼ and a word. A filled mark is certain; an outlined one is less so.

## Charts

- **No dual axes.** Measures with different units go on separate lanes that share the time axis.
- **A colour follows its measure, never its position**, so removing one series does not repaint the others.
- **Every chart has a table** that shows the same values.
- **Light and dark are each chosen** for charts too: marks, grid and labels come from tokens.
- **Status colours are never reused for a series.**
- **Recessive frame.** Grid lines are thin and dashed, axes quiet, labels in the text colours. The data is the loudest thing in the chart.
- **A reading under the pointer is named**: its value, its date, and what it is.
- **Counts start at zero.** Bars are drawn from zero, and a period with nothing in it is an empty slot, not a missing one.

## Maps

- **North up, in true proportions.** A line joins positions as they were recorded and breaks where there is a pause; nothing is snapped to a road.
- **The street map is a choice.** It is off until a person switches it on, the images come through the app's own server, and the OpenStreetMap credit is shown on every map that uses them.
- **Heat counts passes.** A spot's colour is how many separate times it was passed, on a ramp chosen for each theme (`--map-heat`), with a key beside the map.
- **A scroll moves the page.** A map zooms on a pinch, on its buttons, or on a scroll with ⌘ or Ctrl held, and says so.

## Tables

- Numbers and their headings align right with tabular figures; text aligns left. Nothing is centred.
- Units go in the heading, not in every cell.
- Rows are separated by space and a hairline, not by boxes or stripes.

## Layout

- One shell for every app: the rail with the brand and the sections, and a top bar whose tools sit at the end of each screen's header.
- Cards (`.surface`) on a quiet page. Elevation comes from the shadow tokens.
- Every screen works at phone width: the rail becomes a row along the top, grids fall to one column, and controls wrap under the title.
- A printed page is plain: no rail, no shadows, black on white.

## What belongs where

- **In the kit:** anything two apps would both need and that knows nothing of an app's subject: tokens, the shell, controls, surfaces, charts, maps, the table browser, the server core.
- **In an app:** its brand, its sections, its routes and screens, and the roles and components of its own subject.
- An app pins the kit at a version. It changes only when the app moves to a newer one.

## How to check

Run the gallery (`npm run gallery`). It shows every shared component and chart with made-up data, and "Both themes" puts Daylight and Night side by side. A change to the kit is right when the gallery is right in both.
