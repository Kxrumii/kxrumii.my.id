import { BrowserRouter, Route, Routes } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { CollectionProvider } from './context/CollectionContext';
import { CrateProvider } from './context/CrateContext';
import { LoaderProvider } from './context/LoaderContext';
import { ArchivePage } from './pages/ArchivePage';
import { CatalogLayout } from './pages/CatalogLayout';
import { CatalogPage } from './pages/CatalogPage';
import { CollectionPage } from './pages/CollectionPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReleaseDetailPage } from './pages/ReleaseDetailPage';

export default function App() {
  return (
    <BrowserRouter basename="/tugas/pertemuan-8">
      <CrateProvider>
        <CollectionProvider>
          <LoaderProvider>
          <Routes>
            <Route element={<RootLayout />}>
              <Route index element={<ArchivePage />} />
              <Route path="catalog" element={<CatalogLayout />}>
                <Route index element={<CatalogPage />} />
                <Route path=":releaseId" element={<ReleaseDetailPage />} />
              </Route>
              <Route path="collection" element={<CollectionPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          </LoaderProvider>
        </CollectionProvider>
      </CrateProvider>
    </BrowserRouter>
  );
}
