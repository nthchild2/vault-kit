// The frame every screen sits in: the rail with the brand and the sections, and the top bar's tools.
// The app supplies its own brand, sections, tools and rail card; the frame is the same in every app.
import { createContext, useContext, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ToolsContext } from './components.tsx';
import { Icon, type IconName } from './icons.tsx';
import { href } from './lib/router.ts';

export interface NavItem { path: string; label: string; icon: IconName | ReactElement }
/** A group of sections in the rail. The first group usually has no heading. */
export interface NavGroup { label: string | null; items: NavItem[] }
/** The brand at the top of the rail: a short mark (a letter) and the name, linking to the app's home. */
export interface Brand { name: string; mark: ReactNode; path: string }

export type Theme = 'system' | 'light' | 'dark';
/** The theme a person chose, kept in the browser: the system's, Daylight or Night. Pass `fixed` to hold one theme and keep nothing. */
export function useTheme(fixed?: 'light' | 'dark'): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => { if (fixed) return fixed; try { return (localStorage.getItem('theme') as Theme | null) ?? 'system'; } catch { return 'system'; } });
  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
    if (!fixed) try { localStorage.setItem('theme', theme); } catch { /* private mode */ }
  }, [theme, fixed]);
  return [theme, () => setTheme(t => (t === 'system' ? 'light' : t === 'light' ? 'dark' : 'system'))];
}
const ThemeContext = createContext<[Theme, () => void]>(['system', () => {}]);

/** The button that steps through the system's theme, Daylight and Night. It belongs in the shell's tools. */
export function ThemeButton() {
  const [theme, cycle] = useContext(ThemeContext);
  return <button className="iconbtn" onClick={cycle} title={`Theme: ${theme}`} aria-label={`Theme: ${theme}. Change theme`}><Icon name={theme === 'dark' ? 'moon' : theme === 'light' ? 'sun' : 'auto'} /></button>;
}

/** The search field of the top bar. What a search does is the app's to say. */
export function SearchField({ label, onSearch }: { label: string; onSearch: (text: string) => void }) {
  return (
    <form className="field" role="search" onSubmit={e => { e.preventDefault(); const q = new FormData(e.currentTarget).get('q'); if (q) onSearch(String(q)); }}>
      <Icon name="search" /><input name="q" type="search" placeholder={label} aria-label={label} />
    </form>
  );
}

/** The app frame. `path` is the current route's path, which marks the section in view; `tools` are shown at the end of every screen's header;
 *  `railCard` is an optional card at the foot of the rail; `after` is for sheets and dialogs that sit beside the screen rather than in it. */
export function Shell({ brand, nav, path, tools, railCard, after, theme, children }: {
  brand: Brand; nav: NavGroup[]; path: string; tools?: ReactNode; railCard?: ReactNode; after?: ReactNode; theme?: 'light' | 'dark'; children: ReactNode;
}) {
  const themeState = useTheme(theme);
  return (
    <ThemeContext value={themeState}>
      <div className="shell">
        <aside className="rail">
          <a className="brandmark" href={href(brand.path)}><i>{brand.mark}</i><span>{brand.name}</span></a>
          <nav aria-label="Sections">
            {nav.map((g, k) => (
              <div key={k} className="navgroup" role="group" aria-label={g.label ?? 'Overview'}>
                {g.label && <span>{g.label}</span>}
                {g.items.map(n => <a key={n.path} className="navlink" href={href(n.path)} aria-current={path === n.path || path.startsWith(n.path + '/') ? 'page' : undefined}>{typeof n.icon === 'string' ? <Icon name={n.icon} /> : n.icon}{n.label}</a>)}
              </div>
            ))}
          </nav>
          {railCard && <div className="railcard">{railCard}</div>}
        </aside>
        <main className="view">
          <ToolsContext value={tools ?? null}>{children}</ToolsContext>
        </main>
        {after}
      </div>
    </ThemeContext>
  );
}
