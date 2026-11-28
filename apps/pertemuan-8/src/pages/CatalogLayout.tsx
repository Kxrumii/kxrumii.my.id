import { NavLink, Outlet, useParams } from 'react-router';
import { useCrate } from '../context/CrateContext';

/** Layout bersarang buat /catalog dan /catalog/:releaseId (breadcrumb bersama). */
export function CatalogLayout() {
  const { releaseId } = useParams();
  const { byId } = useCrate();
  const current = releaseId ? byId.get(releaseId) : undefined;

  return (
    <div className="catalog-layout">
      {releaseId && (
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <NavLink to="/catalog" end>Catalog</NavLink>
            </li>
            <li aria-current="page">{current?.title ?? 'Record'}</li>
          </ol>
        </nav>
      )}
      <Outlet />
    </div>
  );
}
