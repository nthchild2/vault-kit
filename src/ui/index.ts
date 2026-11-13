// vault-kit/ui: everything a page is built from. The styles are separate: import "vault-kit/tokens.css" and then "vault-kit/ui.css" once, before the app's own styles.
export { Icon, type IconName } from './icons.tsx';
export { Badge, Segmented, Delta, RangeBar, PageHead, ToolsContext } from './components.tsx';
export { Shell, ThemeButton, SearchField, useTheme, type Brand, type NavGroup, type NavItem, type Theme } from './Shell.tsx';
export { StatTile, PERIODS, type Period, type Look, type TileRange } from './StatTile.tsx';
export { DataBrowser } from './DataBrowser.tsx';
export { MiniChart, TraceChart, readings, type MiniPoint } from './charts/readings.tsx';
export { Lanes, type LaneSpan, type LaneEvent, type SpanRows } from './charts/Lanes.tsx';
export { timeTicks } from './charts/axis.ts';
export { useWidth } from './charts/useWidth.ts';
export { DAY, t, iso, fmtDate, fmtMonth, fmtShort, fmtNum, fmtCompact, ago, SLOTS } from './lib/format.ts';
export { useRoute, go, href, type Route } from './lib/router.ts';
export { toPoints, rolling, segments, nearest, mean, medianGap, type Pt, type Measure, type Series, type DailyRow, type PointRow } from './lib/series.ts';
export { get, useApi } from './lib/api.ts';
