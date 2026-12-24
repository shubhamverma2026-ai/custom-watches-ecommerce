import { useEffect, useState } from 'react';
import { CollectionBand } from '../components/home/CollectionBand';
import { DiscoverStyleCarousel } from '../components/home/DiscoverStyleCarousel';
import { HeroCarousel } from '../components/home/HeroCarousel';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { getHomepageData, type HomepageBundle } from '../services/catalogService';

export function HomePage() {
  const [bundle, setBundle] = useState<HomepageBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHomepage = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getHomepageData();
      setBundle(data);
    } catch {
      setError('Unable to load storefront content right now.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadHomepage();
  }, []);

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Loading Custom Watches..." />;
  }

  if (error || !bundle) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold text-brand-ink">
          Unable to load storefront
        </h1>
        <p className="mt-2 text-sm text-neutral-600">{error}</p>
        <div className="mt-6">
          <Button variant="primary" onClick={() => void loadHomepage()}>
            Retry
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="w-full">
      {bundle.sections.map((section) => {
        switch (section.section_key) {
          case 'hero_carousel':
            return <HeroCarousel key={section.id} banners={bundle.banners} />;

          case 'collections_header':
            return (
              <section
                key={section.id}
                className="w-full bg-white py-4 sm:py-5 px-4 border-y border-neutral-100"
              >
                <h2 className="font-editorial text-center text-base sm:text-xl lg:text-[22px] font-semibold uppercase tracking-[0.06em] text-brand-burgundy">
                  {section.title || 'EXPLORE THE COLLECTION DESIGNED FOR YOU'}
                </h2>
              </section>
            );

          case 'collections_list':
            return (
              <div key={section.id}>
                {bundle.collections.map((collection) => (
                  <CollectionBand key={collection.id} collection={collection} />
                ))}
              </div>
            );

          case 'discover_style':
            return (
              <DiscoverStyleCarousel
                key={section.id}
                title={section.title || 'DISCOVER YOUR STYLE'}
                products={bundle.featuredProducts}
                bgStyle={section.bg_style}
              />
            );

          case 'testimonials':
            // Optional section: only rendered if owner toggles it visible in Admin CMS
            return null;

          default:
            return null;
        }
      })}
    </div>
  );
}
