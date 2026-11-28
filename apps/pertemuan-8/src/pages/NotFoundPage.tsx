import { Link } from 'react-router';
import { StatusView } from '../components/StatusView';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('404');
  return (
    <div className="notfound">
      <StatusView
        kind="empty"
        title="This page is not on the shelf."
        message="The link may be mistyped, or the record has moved."
        action={<Link to="/" className="cta cta--small">Back to the archive</Link>}
      />
    </div>
  );
}
