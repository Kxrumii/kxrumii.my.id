import { useLoader } from '../context/LoaderContext';
import { transitionIndex } from '../transition';
import { TransitionLink } from './TransitionLink';

/** Nav tengah atas: wordmark + tautan (titik di bawah yang aktif); status saat loader jalan. */
export function SiteNav() {
  const { status: loaderStatus, phase } = useLoader();
  const loading = loaderStatus !== null && phase !== 'done';

  return (
    <header className="site-nav" data-transition-exit="" data-transition-enter="" style={transitionIndex(0)}>
      <nav className="site-nav__center" aria-label="Main">
        <TransitionLink to="/" end className="site-nav__brand" aria-label="Music Archive, go to the archive">
          Music<span>·</span>Archive
        </TransitionLink>
        {loading ? (
          <span className="site-nav__status" role="status">
            {loaderStatus} <span className="site-nav__spin" aria-hidden="true">↻</span>
          </span>
        ) : (
          <ul className="site-nav__links">
            <li>
              {/* Tujuan dilengkapi saat klik: Archive membuka album yang terakhir dilihat, Catalog halaman tempat barisnya ada. */}
              <TransitionLink to="/" end>Archive</TransitionLink>
            </li>
            <li>
              <TransitionLink to="/catalog">Catalog</TransitionLink>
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
