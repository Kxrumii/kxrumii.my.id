import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useLoader } from '../context/LoaderContext';
import { transitionIndex, usePageReady } from '../transition';
import { Grain } from './Grain';
import { Loader } from './Loader';
import { SiteNav } from './SiteNav';

export function RootLayout() {
  // Shell ini selalu ada, jadi page-ready cukup dikirim sekali setelah commit pertama.
  // Loader-lah yang menunggu data dan cover, bukan transisi antar-dokumen.
  usePageReady();
  const { pathname } = useLocation();
  const { phase } = useLoader();
  const isArchive = pathname === '/';

  // Pindah halaman (bukan cuma ganti query) = mulai dari atas. Layout effect: harus sudah terjadi sebelum
  // View Transition memotret halaman baru.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div
      className={`app-shell${isArchive ? ' is-archive' : ''}`}
      data-loader={phase}
    >
      <Grain />
      <SiteNav />
      <Loader />
      <main className="app-main" data-transition-exit="" data-transition-enter="" style={transitionIndex(1)}>
        <div className="route" key={pathname}>
          <Outlet />
        </div>
      </main>
      {!isArchive && (
        <footer className="app-footer" data-transition-exit="" data-transition-enter="" style={transitionIndex(2)}>
          <span>Music Archive · PAW 08 · React Router</span>
          <span>
            Data <a href="https://musicbrainz.org/" target="_blank" rel="noreferrer">MusicBrainz</a> · Covers{' '}
            <a href="https://coverartarchive.org/" target="_blank" rel="noreferrer">Cover Art Archive</a> · Audio{' '}
            <a href="https://music.apple.com/" target="_blank" rel="noreferrer">Apple Music</a> previews
          </span>
        </footer>
      )}
    </div>
  );
}
