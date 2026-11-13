# vault-kit

One design and one read-only server core for local, private viewers of a personal data vault. The apps built on it look and behave alike because they are made of the same parts. The rules they follow are in [DESIGN.md](DESIGN.md).

The kit holds no personal data and knows nothing about what an app shows.

## What is in it

| Entry point | What it gives |
|---|---|
| `vault-kit/tokens.css` | The colours, shadows and fonts, for Daylight and Night |
| `vault-kit/ui.css` | The styles of everything below, built from the tokens |
| `vault-kit/ui` | The shell, controls, charts, the table browser and the page helpers (React) |
| `vault-kit/server` | The read-only server core (Node) |

**`vault-kit/ui`**

- `Shell`, with `ThemeButton` and `SearchField`: the rail, the sections and the top bar. The app gives the brand, the sections, the tools and an optional rail card.
- `PageHead`, `Icon`, `Badge`, `Segmented`, `Delta`, `RangeBar`.
- `StatTile`, `MiniChart`, `TraceChart`: one measure over a period. The app gives each measure its colour and icon.
- `Lanes`: measures on separate lanes that share one time axis, with optional rows of spans and events that the app supplies. A value is one day unless `period` says it is a week, a month or a year.
- `PeriodBars`: counts per period as bars from zero, stacked by series when there is more than one.
- `YearGrid`: a year as a grid of days, each tinted by how much was recorded on it.
- `RankList`: names with a count each, largest first or in a fixed order.
- `HeatMap`, with `HeatKey`: all movement on one map, coloured by how many separate times a spot was passed. It can be dragged and zoomed.
- `PathMap`: a few stretches of movement on a map, such as one day's travel or one route.
- `useStreets`, `StreetsButton`, `MapCredit`: the "Street map" switch both maps share. It is off until a person switches it on, and the map images are asked from the app's own server (`createTiles` below), never from the page.
- `DataBrowser`: every table in the vault, and any page of one. `names` gives each database a plain name.
- Helpers: `useApi` and `get` (ask the local API), `useRoute`, `go` and `href` (addresses kept in the hash), the `fmt…` functions, and the series helpers (`toPoints`, `rolling`, `segments`, `nearest`, `medianGap`).

**`vault-kit/server`**

- `openVault(databases, { cacheDir, cache })`: opens one database or several named ones, read-only, and the app's own cache outside the vault. The app passes its cache builder. A vault file that changes is reopened on the next request.
- `serve({ name, vault, port, routes, folders })`: a plain HTTP server on 127.0.0.1, GET only, JSON answers. A route can also answer with `sendFile`, `sendBytes` or `notFound`. `folders` serves files from a folder under a prefix, only the kinds named and only from inside it.
- `dataTables`, `dataRows`, `tablesReadIn`: the two routes the table browser asks. Their options can keep columns off the screen (`hide`) and say in plain words what a table holds (`describe`).
- `createTiles({ dir, userAgent })`: street-map images, fetched once from OpenStreetMap and kept in the app's cache. Only for a feature a person switches on.
- `cached(vault, key, make)`: keeps a result until the vault is reopened.

## Use it in an app

Name the kit as a dependency at a fixed version (a git tag), so the app changes only when you move it to a newer kit:

```json
"dependencies": { "vault-kit": "git+<address of this repository>#v0.2.0" }
```

Installing from git builds the kit (`prepare` runs `tsc`), because Node will not run TypeScript from inside `node_modules`.

While working on the kit, point the app at the local folder instead and build the kit after each change (`npm run dev` rebuilds as you edit):

```json
"dependencies": { "vault-kit": "file:../vault-kit" }
```

With a local folder the kit is linked, not copied, so two settings are needed in the app's `vite.config.ts`: use the app's own copy of the libraries both share, and let the dev server hand out the kit's fonts from the kit's folder. Neither is needed once the kit is installed from a tag.

```ts
import { defineConfig, searchForWorkspaceRoot } from 'vite';

export default defineConfig({
  resolve: { dedupe: ['react', 'react-dom', 'd3-scale', 'd3-shape'] },
  server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), '../vault-kit'] } },
});
```

The fonts (Outfit and Plus Jakarta Sans) come with `tokens.css`; an app does not install or import them itself.

**The page**

```tsx
import 'vault-kit/tokens.css';
import 'vault-kit/ui.css';
import './app.css';   // the app's own styles come last
import { Shell, ThemeButton, SearchField, PageHead, useRoute, go } from 'vault-kit/ui';

function App() {
  const route = useRoute('/home');
  return (
    <Shell brand={{ name: 'My viewer', mark: 'm', path: '/home' }} path={route.path}
      nav={[{ label: null, items: [{ path: '/home', label: 'Home', icon: 'home' }] }]}
      tools={<><SearchField label="Search" onSearch={q => go('/search', { q })} /><ThemeButton /></>}>
      {route.path === '/home' && <div className="page"><PageHead title="Home" /></div>}
    </Shell>
  );
}
```

**The server**

```ts
import { openVault, serve, dataTables, dataRows, createTiles, sendBytes, notFound } from 'vault-kit/server';

const vault = openVault({ main: '/path/to/one.sqlite', mail: '/path/to/another.sqlite' }, { cacheDir: '/path/outside/the/vault' });
serve({ name: 'My viewer', vault, port: 4400, routes: {
  '/api/data': v => dataTables(v),
  '/api/data/rows': (v, q) => dataRows(v, q),
  '/api/count': v => v.dbs.mail.prepare('SELECT count(*) AS n FROM messages').get(),
} });
```

An app that shows a map adds the route the maps ask for street-map images. Nothing is fetched unless a person has switched "Street map" on:

```ts
const { tile } = createTiles({ dir: '/path/outside/the/vault/tiles', userAgent: 'MyViewer/0.1 (local use)' });
// in routes:
'/api/tile': async (_v, q) => { const png = await tile(Number(q.get('z')), Number(q.get('x')), Number(q.get('y'))); return png ? sendBytes(png, 'image/png', 604800) : notFound(); },
```

## Work on the kit

You need Node 26.

```bash
npm install
```

```bash
npm run gallery
```

The gallery opens on http://127.0.0.1:5199 and shows every shared component, chart and map with made-up data. "Both themes" puts Daylight and Night side by side. It is the test that the apps match. Its maps ask nobody for map images: the street map there is drawn on the page.

```bash
npm run typecheck
```

```bash
npm run build
```

Conventions the server core understands, all optional: a database may mark itself as being rebuilt (`_about.build_state = 'building'`), and it may name each table's time column in a `time_basis` table, which the table browser uses for the dates a table covers.
