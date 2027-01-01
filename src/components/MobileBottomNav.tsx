import { BookOpen, Feather, Heart, Home, ShoppingBag } from 'lucide-react';
import { toBengaliDigits } from '../lib/price';

interface MobileBottomNavProps {
  cartCount: number;
  wishlistCount: number;
  activeWishlist: boolean;
  onHome: () => void;
  onBooks: () => void;
  onWriters: () => void;
  onWishlist: () => void;
  onCart: () => void;
}

export function MobileBottomNav({
  cartCount,
  wishlistCount,
  activeWishlist,
  onHome,
  onBooks,
  onWriters,
  onWishlist,
  onCart,
}: MobileBottomNavProps) {
  const itemClass =
    'relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors cursor-pointer';

  return (
    <nav
      aria-label="মোবাইল নেভিগেশন"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--line)] shadow-[0_-6px_20px_-8px_rgba(9,25,20,0.22)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={onHome}
          className={`${itemClass} text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)]`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span>হোম</span>
        </button>

        <button
          type="button"
          onClick={onBooks}
          className={`${itemClass} text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)]`}
        >
          <BookOpen className="w-[18px] h-[18px]" />
          <span>বই</span>
        </button>

        <button
          type="button"
          onClick={onWriters}
          className={`${itemClass} text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)]`}
        >
          <Feather className="w-[18px] h-[18px]" />
          <span>লেখক</span>
        </button>

        <button
          type="button"
          onClick={onWishlist}
          className={`${itemClass} ${
            activeWishlist
              ? 'text-[#b83227] dark:text-[#f0958b]'
              : 'text-[var(--muted)] hover:text-[#b83227] dark:hover:text-[#f0958b]'
          }`}
        >
          <span className="relative">
            <Heart className={`w-[18px] h-[18px] ${activeWishlist ? 'fill-current' : ''}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#b83227] text-white text-[9px] font-semibold grid place-items-center tabular-nums">
                {toBengaliDigits(wishlistCount)}
              </span>
            )}
          </span>
          <span>পছন্দ</span>
        </button>

        <button
          type="button"
          onClick={onCart}
          className={`${itemClass} text-[var(--deep)] dark:text-[var(--gold)]`}
        >
          <span className="relative">
            <ShoppingBag className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--gold)] text-[#14231e] text-[9px] font-semibold grid place-items-center tabular-nums">
                {toBengaliDigits(cartCount)}
              </span>
            )}
          </span>
          <span>কার্ট</span>
        </button>
      </div>
    </nav>
  );
}
