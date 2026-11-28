import { Outlet, useLocation } from 'react-router';
import { transitionIndex, usePageReady } from '../transition';
import { Grain } from './Grain';
import { SiteNav } from './SiteNav';

export function RootLayout() {
  // Shell ini selalu ada, jadi page-ready cukup dikirim sekali setelah commit pertama.
  usePageReady();
  const { pathname } = useLocation();
  const isArchive = pathname === '/';

  return (
    <div className={`app-shell${isArchive ? ' is-archive' : ''}`}>
      <Grain />
      <SiteNav />
      <main className="app-main" data-transition-exit="" data-transition-enter="" style={transitionIndex(1)}>
        <Outlet />
      </main>
      {!isArchive && (
        <footer className="app-footer" data-transition-exit="" data-transition-enter="" style={transitionIndex(2)}>
          <span>PAW · Pertemuan 08 · React Router</span>
          <span>
            Data <a href="https://musicbrainz.org/" target="_blank" rel="noreferrer">MusicBrainz</a> · Cover{' '}
            <a href="https://coverartarchive.org/" target="_blank" rel="noreferrer">Cover Art Archive</a>
          </span>
        </footer>
      )}
    </div>
  );
}
