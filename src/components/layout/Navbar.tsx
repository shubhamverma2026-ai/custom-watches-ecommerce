import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  Mic,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { BrandLogo } from '../ui/BrandLogo';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

export function Navbar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { itemCount, wishlistCount } = useCart();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setIsMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleVoiceSearch = () => {
    const win = window as SpeechWindow;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Voice search is not supported in this browser.', 'info');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setQuery(transcript);
        navigate(`/shop?q=${encodeURIComponent(transcript)}`);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      showToast('Could not capture voice input. Try typing instead.', 'info');
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognition.start();
  };

  const searchBar = (
    <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full">
      <Search
        className="h-4 w-4 text-neutral-500 absolute left-3.5 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search"
        aria-label="Search watches"
        className="w-full rounded-md bg-neutral-100 py-2 pl-10 pr-16 text-sm text-brand-ink placeholder:text-neutral-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-burgundy/30 border border-transparent focus:border-brand-burgundy/40 transition-colors"
      />
      <div className="absolute right-2.5 flex items-center gap-1">
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="rounded p-1 text-neutral-400 hover:text-neutral-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleVoiceSearch}
          aria-label="Voice search"
          title="Voice search"
          className={`rounded p-1 transition-colors ${
            isListening
              ? 'text-brand-burgundy animate-pulse'
              : 'text-neutral-600 hover:text-brand-burgundy'
          }`}
        >
          <Mic className="h-4 w-4" />
        </button>
      </div>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Primary Row */}
        <div className="flex h-16 sm:h-[70px] items-center justify-between gap-4">
          {/* Mobile Menu Trigger + Brand Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden rounded-md p-1.5 text-brand-ink hover:bg-neutral-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" aria-label="Custom Watches Home" className="shrink-0 py-1">
              <BrandLogo />
            </Link>
          </div>

          {/* Desktop / Tablet Search Bar */}
          <div className="hidden md:block flex-1 max-w-2xl mx-4 lg:mx-8">{searchBar}</div>

          {/* Right Utility Actions (PDF icon-above-label layout on md+, compact on mobile) */}
          <nav aria-label="Customer utilities" className="flex items-center gap-4 sm:gap-6 shrink-0">
            <Link
              to="/account"
              className="hidden sm:flex flex-col items-center gap-0.5 text-neutral-800 hover:text-brand-burgundy transition-colors"
            >
              <User className="h-[18px] w-[18px] stroke-[1.75]" />
              <span className="text-[11px] font-medium whitespace-nowrap">
                {user ? 'Account' : 'Account'}
              </span>
            </Link>

            <Link
              to="/wishlist"
              className="relative flex flex-col items-center gap-0.5 text-neutral-800 hover:text-brand-burgundy transition-colors"
            >
              <span className="relative">
                <Heart className="h-[18px] w-[18px] stroke-[1.75]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-burgundy px-1 text-[10px] font-semibold text-white">
                    {wishlistCount}
                  </span>
                )}
              </span>
              <span className="hidden sm:inline text-[11px] font-medium whitespace-nowrap">
                Wishlist
              </span>
            </Link>

            <Link
              to="/cart"
              className="relative flex flex-col items-center gap-0.5 text-neutral-800 hover:text-brand-burgundy transition-colors"
            >
              <span className="relative">
                <ShoppingBag className="h-[18px] w-[18px] stroke-[1.75]" />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-burgundy px-1 text-[10px] font-semibold text-white">
                    {itemCount}
                  </span>
                )}
              </span>
              <span className="hidden sm:inline text-[11px] font-medium whitespace-nowrap">
                Cart
              </span>
            </Link>

            <Link
              to="/track-order"
              className="hidden sm:flex flex-col items-center gap-0.5 text-neutral-800 hover:text-brand-burgundy transition-colors"
            >
              <Package className="h-[18px] w-[18px] stroke-[1.75]" />
              <span className="text-[11px] font-medium whitespace-nowrap">Track Order</span>
            </Link>
          </nav>
        </div>

        {/* Mobile Search Row */}
        <div className="md:hidden pb-3">{searchBar}</div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
              {[
                { label: 'Home', to: '/' },
                { label: 'Shop All Watches', to: '/shop' },
                { label: 'Wishlist', to: '/wishlist' },
                { label: 'Shopping Cart', to: '/cart' },
                { label: 'Track Order', to: '/track-order' },
                { label: 'My Account', to: '/account' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-brand-ink hover:bg-brand-cream/70 hover:text-brand-burgundy transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
