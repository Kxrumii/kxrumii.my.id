import { Outlet, useParams } from 'react-router';
import { TransitionLink } from '../components/TransitionLink';
import { useCrate } from '../context/CrateContext';
import { enterIndex } from '../utils/transition';

/** Layout bersarang buat /catalog dan /catalog/:releaseId (breadcrumb bersama). */
export function CatalogLayout() {
  const { releaseId } = useParams();
  const { byId } = useCrate();
  const current = releaseId ? byId.get(releaseId) : undefined;

  return (
    <div className="catalog-layout">
      {releaseId && (
        <nav className="breadcrumb" aria-label="Breadcrumb" data-enter="" style={enterIndex(0)}>
          <ol>
            <li>
              {/* Dilengkapi saat klik: membuka halaman Catalog tempat baris album ini ada. */}
              <TransitionLink to="/catalog" end>Catalog</TransitionLink>
            </li>
            <li aria-current="page">{current?.title ?? 'Record'}</li>
          </ol>
        </nav>
      )}
      <Outlet />
    </div>
  );
}
