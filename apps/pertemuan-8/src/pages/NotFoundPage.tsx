import { Link } from 'react-router';
import { StatusView } from '../components/StatusView';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStageScene } from '../hooks/useStageScene';
import { HIDDEN } from '../scene/types';

export function NotFoundPage() {
  usePageTitle('404');
  useStageScene(() => HIDDEN, 'hidden');
  return (
    <div className="notfound">
      <StatusView
        kind="empty"
        title="Halaman ini nggak ada di rak."
        message="Mungkin link-nya salah ketik atau rilisannya sudah dipindah."
        action={<Link to="/" className="btn btn--solid">Kembali ke Archive</Link>}
      />
    </div>
  );
}
