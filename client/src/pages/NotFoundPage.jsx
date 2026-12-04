import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="card" style={{ maxWidth: '36rem' }}>
      <h1>Page not found</h1>
      <p>Sorry, we couldn&apos;t find that page.</p>
      <Link to="/" className="btn btn--primary">
        Go to the home page
      </Link>
    </div>
  );
}
