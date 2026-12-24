import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-burgundy">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
        We couldn&apos;t find that timepiece or page.
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        The link may have moved or been unpublished. Return to the storefront to continue browsing.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/">
          <Button variant="primary">Return Home</Button>
        </Link>
        <Link to="/shop">
          <Button variant="secondary">Browse Watches</Button>
        </Link>
      </div>
    </section>
  );
}
