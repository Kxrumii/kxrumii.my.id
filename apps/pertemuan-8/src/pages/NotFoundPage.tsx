import { TransitionLink } from '../components/TransitionLink';
import { StatusView } from '../components/StatusView';
import { usePageTitle } from '../hooks/usePageTitle';

export function NotFoundPage() {
  usePageTitle('404');
  return (
    <div className="notfound" data-enter="">
      <StatusView
        kind="empty"
        title="This page is not on the shelf."
        message="The link may be mistyped, or the record has moved."
        action={<TransitionLink to="/" className="cta cta--small">Back to the archive</TransitionLink>}
      />
    </div>
  );
}
