// The kit's line icons: one stroke weight, drawn on a 24 by 24 grid.
import type { ReactNode } from 'react';

const PATHS = {
  home: <path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  trends: <path d="M3 17l5-6 4 3 5-7 4 4M3 21h18" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  bulb: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  flask: <><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" /><path d="M7.5 14h9" /></>,
  pill: <><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)" /><path d="M9.5 8.5l5 7" /></>,
  scan: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="12" cy="12" r="4" /></>,
  doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  auto: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 7a5 5 0 0 1 0 10z" fill="currentColor" stroke="none" /></>,
  alert: <path d="M12 4v9M12 18v.5" />,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  steps: <path d="M13 4l-2 6 4 2-2 8M7 20l3-6M17 8l2 3" />,
  scale: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9l3 3 3-4" /></>,
  wind: <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5" />,
  visit: <><rect x="4" y="4" width="16" height="17" rx="3" /><path d="M8 2v4M16 2v4M4 10h16" /></>,
  chevron: <path d="M9 6l6 6-6 6" />,
  table: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M3 10h18M3 15h18M10 4v16" /></>,
  rings: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /></>,
  mind: <><path d="M12 5a3.5 3.5 0 0 0-6.4 1.6A3.6 3.6 0 0 0 4 12.5 3.6 3.6 0 0 0 7 18a3 3 0 0 0 5 .6z" /><path d="M12 5a3.5 3.5 0 0 1 6.4 1.6A3.6 3.6 0 0 1 20 12.5 3.6 3.6 0 0 1 17 18a3 3 0 0 1-5 .6" /></>,
  play: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5.5 3.5-5.5 3.5z" /></>,
};
export type IconName = keyof typeof PATHS;
/** An icon from the kit's set by name, or the app's own drawing as children: paths on the same 24 by 24 grid. */
export const Icon = ({ name, children }: { name?: IconName; children?: ReactNode }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden>{name ? PATHS[name] : children}</svg>;
