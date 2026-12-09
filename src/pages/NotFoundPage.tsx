import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-md text-center">
        <p className="mb-2 text-sm font-bold uppercase tracking-widest text-emerald-600">404</p>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight">This page does not exist</h1>
        <p className="mb-6 text-sm text-text-secondary">
          The link may be outdated. Head back to your dashboard to keep your momentum going.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/dashboard">
            <Button variant="primary">Go to dashboard</Button>
          </Link>
          <Link to="/">
            <Button variant="outline">Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
