import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { getActiveCategories, getFilteredProducts } from '../services/catalogService';
import type { Category, Product } from '../types';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';
const PAGE_SIZE = 4;

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const inStockParam = searchParams.get('stock') === 'in_stock';
  const sortParam = (searchParams.get('sort') as SortOption) || 'featured';
  const pageParam = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(queryParam);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchInput(queryParam);
  }, [queryParam]);

  useEffect(() => {
    getActiveCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setIsLoading(true);
        setError(null);
        const result = await getFilteredProducts({
          query: queryParam,
          categorySlug: categoryParam,
          inStockOnly: inStockParam,
          sortBy: sortParam,
          page: pageParam,
          pageSize: PAGE_SIZE,
        });
        if (!active) return;
        setProducts(result.products);
        setTotalCount(result.totalCount);
        setTotalPages(result.totalPages);
      } catch {
        if (active) setError('Failed to load watches. Please try again.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [queryParam, categoryParam, inStockParam, sortParam, pageParam]);

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ q: searchInput.trim() || null });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(queryParam || categoryParam || inStockParam);

  return (
    <div className="w-full">
      {/* Editorial Header */}
      <section className="bg-brand-cream/70 border-b border-neutral-200/70 py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
            Curated Timepieces
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
            Shop Custom Wristwatches
          </h1>
          <p className="mt-2 text-sm text-neutral-600 max-w-xl mx-auto">
            Browse our full collection and personalize dials with your own photo and case finishes on every customizable model.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Filter & Sort Toolbar */}
        <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by watch name, style, or SKU..."
                className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-10 pr-20 text-sm focus:border-brand-burgundy focus:outline-none focus:ring-2 focus:ring-brand-burgundy/20"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded bg-brand-burgundy px-3 py-1 text-xs font-semibold text-white hover:bg-brand-burgundy-dark"
              >
                Search
              </button>
            </form>

            {/* Availability + Sort Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-brand-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockParam}
                  onChange={(e) =>
                    updateParam({ stock: e.target.checked ? 'in_stock' : null })
                  }
                  className="h-3.5 w-3.5 rounded accent-brand-burgundy"
                />
                In Stock Only
              </label>

              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-neutral-500" />
                <select
                  aria-label="Sort watches"
                  value={sortParam}
                  onChange={(e) => updateParam({ sort: e.target.value })}
                  className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-brand-ink focus:border-brand-burgundy focus:outline-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="newest">Sort: Newest</option>
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateParam({ category: null })}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !categoryParam
                  ? 'bg-brand-burgundy text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam({ category: cat.slug })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  categoryParam === cat.slug
                    ? 'bg-brand-burgundy text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {cat.name}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-burgundy hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-5 flex items-center justify-between text-xs text-neutral-500">
          <span>
            Showing <strong className="text-brand-ink">{products.length}</strong> of{' '}
            <strong className="text-brand-ink">{totalCount}</strong> watches
          </span>
          {queryParam && (
            <span>
              Search: <strong className="text-brand-ink">&ldquo;{queryParam}&rdquo;</strong>
            </span>
          )}
        </div>

        {/* Product Grid / States */}
        {isLoading ? (
          <LoadingSpinner label="Loading watches..." />
        ) : error ? (
          <div className="mt-10 rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
            {error}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-12 rounded-xl border border-neutral-200 bg-brand-blush-soft/30 py-14 px-6 text-center">
            <h2 className="font-editorial text-2xl font-semibold text-brand-ink">
              No watches match your filters
            </h2>
            <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
              Try clearing your search term or switching categories to explore our available timepieces.
            </p>
            <div className="mt-6">
              <Button variant="primary" onClick={clearAllFilters}>
                Reset Filters
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Catalog pagination"
                className="mt-10 flex items-center justify-center gap-2"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pageParam <= 1}
                  onClick={() => updateParam({ page: String(pageParam - 1) })}
                >
                  Previous
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => updateParam({ page: String(pageNum) })}
                    className={`h-8 w-8 rounded text-xs font-semibold transition-colors ${
                      pageNum === pageParam
                        ? 'bg-brand-burgundy text-white'
                        : 'border border-neutral-300 bg-white text-brand-ink hover:border-brand-burgundy'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pageParam >= totalPages}
                  onClick={() => updateParam({ page: String(pageParam + 1) })}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
