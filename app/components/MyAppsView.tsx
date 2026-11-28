"use client";

import { useEffect, useMemo, useState } from "react";
import { appUrl, FAVOURITES_EVENT, readFavourites, toggleFavourite } from "sanapp-common-ui";

export type MyAppEntry = {
  id: string;
  clientId: string;
  name: string;
  description: string | null;
  url: string;
  category: string;
  openInNewTab: boolean;
};

type ViewMode = "cards" | "list";
const VIEW_KEY = "iipe-my-apps-view";

function normPath(p: string | null | undefined): string | null {
  if (!p) return null;
  const clean = p.trim().replace(/\/+$/, "") || "/";
  return clean === "/" ? null : clean;
}

function urlPath(u: string): string | null {
  try {
    return normPath(new URL(u).pathname);
  } catch {
    return normPath(u);
  }
}

function appInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => (w.replace(/[^a-zA-Z0-9]/g, "")[0] ?? "").toUpperCase())
    .join("") || "AP";
}

function StarIcon({ on, size = 17 }: { on: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={on ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45l-5.8 3.05 1.1-6.45-4.7-4.6 6.5-.95L12 2.6z" />
    </svg>
  );
}

function StarButton({ app, on, onToggle }: { app: MyAppEntry; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`iipe-apps-star${on ? " on" : ""}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${app.name} from favourites` : `Add ${app.name} to favourites`}
      title={on ? "Remove from favourites" : "Add to favourites"}
    >
      <StarIcon on={on} />
    </button>
  );
}

export function MyAppsView({
  initialApps,
  currentPath,
}: {
  initialApps: MyAppEntry[];
  currentPath?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<ViewMode>("cards");
  const [favs, setFavs] = useState<string[]>([]);
  const [herePath, setHerePath] = useState<string | null>(() => normPath(currentPath));

  useEffect(() => {
    setFavs(readFavourites());
    const refresh = () => setFavs(readFavourites());
    window.addEventListener(FAVOURITES_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(FAVOURITES_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (herePath) return;
    try {
      setHerePath(urlPath(document.referrer));
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "cards" || saved === "list") setView(saved);
    } catch {
      /* ignore */
    }
  }, []);

  function changeView(next: ViewMode) {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* ignore */
    }
  }

  function toggleFav(app: MyAppEntry) {
    setFavs(toggleFavourite(app.clientId));
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialApps;
    return initialApps.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [initialApps, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, MyAppEntry[]>();
    for (const app of filtered) {
      const cat = app.category.trim() || "General";
      const list = map.get(cat) ?? [];
      list.push(app);
      map.set(cat, list);
    }
    return Array.from(map.entries())
      .map(([category, apps]) => ({
        category,
        apps: apps.sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => a.category.localeCompare(b.category));
  }, [filtered]);

  const favouriteApps = useMemo(
    () => filtered.filter((a) => favs.includes(a.clientId)),
    [filtered, favs]
  );

  const isHere = (app: MyAppEntry) => {
    const p = urlPath(app.url);
    return !!p && !!herePath && p === herePath;
  };

  const total = initialApps.length;

  const section = (key: string, title: string, apps: MyAppEntry[], accentTitle = false) => (
    <section key={key} style={{ marginBottom: 26 }}>
      <div className="iipe-row" style={{ marginBottom: 12 }}>
        <h2 className="iipe-category-title" style={{ margin: 0 }}>
          {accentTitle ? "★ " : ""}
          {title}
        </h2>
        <span className="iipe-badge">
          {apps.length} app{apps.length === 1 ? "" : "s"}
        </span>
      </div>

      {view === "cards" ? (
        <div className="main-apps-grid">
          {apps.map((a) => {
            const here = isHere(a);
            const on = favs.includes(a.clientId);
            return (
              <div className={`main-app-card${here ? " here" : ""}`} key={a.id}>
                <div className="main-app-card-top">
                  <div className="main-app-monogram" aria-hidden="true">
                    {appInitials(a.name)}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 className="main-app-title">{a.name}</h3>
                    <div style={{ marginTop: 4 }}>
                      {here ? (
                        <span className="iipe-badge accent" title="You are currently in this application">
                          ● You are here
                        </span>
                      ) : (
                        <span className="iipe-badge">{a.category}</span>
                      )}
                    </div>
                  </div>
                  <StarButton app={a} on={on} onToggle={() => toggleFav(a)} />
                </div>

                {a.description ? (
                  <p className="main-app-desc">{a.description}</p>
                ) : (
                  <div style={{ flex: 1 }} />
                )}

                <div className="main-app-foot">
                  <span className="iipe-muted" style={{ fontSize: "0.75rem" }}>
                    {a.openInNewTab ? "Opens in new tab" : "Opens in this tab"}
                  </span>
                  <a
                    className="iipe-btn"
                    style={{ height: 34, padding: "0 13px", fontSize: "0.82rem" }}
                    href={appUrl(a.url)}
                    target={a.openInNewTab ? "_blank" : "_self"}
                    rel={a.openInNewTab ? "noreferrer" : undefined}
                  >
                    {here ? "Current app" : "Open"}
                    {a.openInNewTab ? " ↗" : " →"}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="iipe-card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="iipe-table-scroll">
            <table className="iipe-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Category</th>
                  <th>URL</th>
                  <th style={{ textAlign: "right" }}>Open</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => {
                  const here = isHere(a);
                  const on = favs.includes(a.clientId);
                  return (
                    <tr key={a.id} style={here ? { background: "var(--iipe-primary-50)" } : undefined}>
                      <td>
                        <span className="iipe-row" style={{ gap: 6 }}>
                          <strong>{a.name}</strong>
                          <StarButton app={a} on={on} onToggle={() => toggleFav(a)} />
                          {here && (
                            <span className="iipe-badge accent" title="You are currently in this application">
                              ● You are here
                            </span>
                          )}
                        </span>
                        {a.description && <div className="iipe-muted">{a.description}</div>}
                      </td>
                      <td>
                        <span className="iipe-badge">{a.category}</span>
                      </td>
                      <td className="iipe-muted">{appUrl(a.url)}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <a
                          className="iipe-btn secondary"
                          style={{ height: 32, padding: "0 12px", fontSize: "0.8rem" }}
                          href={appUrl(a.url)}
                          target={a.openInNewTab ? "_blank" : "_self"}
                          rel={a.openInNewTab ? "noreferrer" : undefined}
                        >
                          {here ? "Current" : `Open ${a.openInNewTab ? "↗" : "→"}`}
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );

  return (
    <div>
      <div className="main-launcher-bar">
        <div className="main-search-wrap">
          <span className="main-search-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            className="iipe-input"
            placeholder="Search applications…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search applications"
          />
        </div>
        <span className="iipe-spacer" />
        <div className="main-segmented" role="group" aria-label="View mode">
          <button
            type="button"
            className={`main-seg-btn${view === "cards" ? " active" : ""}`}
            onClick={() => changeView("cards")}
            aria-pressed={view === "cards"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            Cards
          </button>
          <button
            type="button"
            className={`main-seg-btn${view === "list" ? " active" : ""}`}
            onClick={() => changeView("list")}
            aria-pressed={view === "list"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            List
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="iipe-card">
          <div className="iipe-alert" style={{ marginBottom: 0 }}>
            {total === 0
              ? "You don't have access to any application yet. Ask an administrator to grant access from the access matrix."
              : `No applications match "${query}".`}
          </div>
        </div>
      ) : (
        <>
          {favouriteApps.length > 0 && section("favourites", "Favourites", favouriteApps, true)}
          {grouped.map(({ category, apps }) => section(category, category, apps))}
        </>
      )}
    </div>
  );
}
