import { NavLink } from 'react-router';
import { useCollection } from '../context/CollectionContext';
import { useLoader } from '../context/LoaderContext';
import { transitionIndex } from '../transition';

/** Nav tengah atas: wordmark + tautan (titik di bawah yang aktif); status saat loader jalan. */
export function SiteNav() {
  const { count } = useCollection();
  const { status: loaderStatus, phase } = useLoader();
  const loading = loaderStatus !== null && phase !== 'done';

  return (
    <header className="site-nav" data-transition-exit="" data-transition-enter="" style={transitionIndex(0)}>
      <nav className="site-nav__center" aria-label="Navigasi utama">
        <NavLink to="/" end className="site-nav__brand" aria-label="Arsip Musik, ke Archive">
          Arsip<span>·</span>Musik
        </NavLink>
        {loading ? (
          <span className="site-nav__status" role="status">
            {loaderStatus} <span className="site-nav__spin" aria-hidden="true">↻</span>
          </span>
        ) : (
          <ul className="site-nav__links">
            <li>
              <NavLink to="/" end>Archive</NavLink>
            </li>
            <li>
              <NavLink to="/catalog">Index</NavLink>
            </li>
            <li>
              <NavLink to="/collection">
                Koleksi{count > 0 && <sup>{count}</sup>}
              </NavLink>
            </li>
          </ul>
        )}
      </nav>
      <a
        className="site-nav__back"
        href="/tugas/"
        data-transition-link="document"
        data-transition-page="portal"
        data-transition-canvas="#0b0b0b"
      >
        PAW / 08 <span aria-hidden="true">↗</span>
      </a>
    </header>
  );
}
