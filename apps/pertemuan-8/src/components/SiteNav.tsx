import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { useCollection } from '../context/CollectionContext';
import { useCrate } from '../context/CrateContext';
import { useStage } from '../context/StageContext';
import { transitionIndex } from '../transition';

export function SiteNav() {
  const { count } = useCollection();
  // Selama loader jalan, tengah nav menampilkan status muat.
  const { loaderStatus: status, loaderPhase } = useStage();
  const { releases } = useCrate();
  // Local state: menu di layar kecil.
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-nav" data-transition-exit="" data-transition-enter="" style={transitionIndex(0)}>
      <a
        className="site-nav__back"
        href="/tugas/"
        data-transition-link="document"
        data-transition-page="portal"
        data-transition-canvas="#0b0b0b"
      >
        <span aria-hidden="true">←</span> PAW / 08
      </a>

      <nav className={`site-nav__pill${open ? ' is-open' : ''}`} aria-label="Navigasi utama">
        <NavLink to="/" end className="site-nav__brand">
          Arsip<span>●</span>Musik
        </NavLink>
        {status && loaderPhase !== 'done' ? (
          <span className="site-nav__status" role="status">
            <span className="spinner" aria-hidden="true" />
            {status}
          </span>
        ) : (
          <>
            <button
              type="button"
              className="site-nav__toggle"
              aria-expanded={open}
              aria-controls="site-nav-links"
              onClick={() => setOpen((value) => !value)}
            >
              Menu
            </button>
            <ul id="site-nav-links" className="site-nav__links">
              <li>
                <NavLink to="/" end>Archive</NavLink>
              </li>
              <li>
                <NavLink to="/catalog">
                  Index <sup>{releases.length || ''}</sup>
                </NavLink>
              </li>
              <li>
                <NavLink to="/collection">
                  Koleksi <sup>{count || ''}</sup>
                </NavLink>
              </li>
            </ul>
          </>
        )}
      </nav>
    </header>
  );
}
