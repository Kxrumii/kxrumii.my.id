import { BrowserRouter, Route, Routes } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { CrateProvider } from './context/CrateContext';
import { LoaderProvider } from './context/LoaderContext';
import { ArchivePage } from './pages/ArchivePage';
import { CatalogLayout } from './pages/CatalogLayout';
import { CatalogPage } from './pages/CatalogPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReleaseDetailPage } from './pages/ReleaseDetailPage';

export default function App() {
  return (
    <BrowserRouter basename="/tugas/pertemuan-8">
      <CrateProvider>
        <LoaderProvider>
          <Routes>
            <Route element={<RootLayout />}>
              <Route index element={<ArchivePage />} />
              <Route path="catalog" element={<CatalogLayout />}>
                <Route index element={<CatalogPage />} />
                <Route path=":releaseId" element={<ReleaseDetailPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </LoaderProvider>
      </CrateProvider>
    </BrowserRouter>
  );
}
