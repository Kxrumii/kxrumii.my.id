import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useStage } from '../context/StageContext';
import { transitionIndex, usePageReady } from '../transition';
import { Grain } from './Grain';
import { Loader } from './Loader';
import { SiteNav } from './SiteNav';
import { StageCanvas } from './StageCanvas';

export function RootLayout() {
  // Shell ini selalu ada, jadi page-ready cukup dikirim sekali setelah commit pertama.
  // Loader-lah yang menunggu scene, bukan transisi antar-dokumen.
  usePageReady();
  const { pathname } = useLocation();
  const { mode, loaderPhase } = useStage();
  const isArchive = pathname === '/';

  // Pindah halaman (bukan cuma ganti query) = mulai dari atas.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div
      className={`app-shell${isArchive ? ' is-archive' : ''}${mode === 'webgl' ? ' stage-webgl' : ''}`}
      data-loader={loaderPhase}
    >
      <StageCanvas />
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
