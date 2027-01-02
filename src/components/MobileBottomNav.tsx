import { BookOpen, Home, LayoutGrid, ShoppingCart, User } from 'lucide-react';
import { toBengaliDigits } from '../lib/price';

interface MobileBottomNavProps {
  cartCount: number;
  wishlistCount: number;
  activeWishlist: boolean;
  onHome: () => void;
  onCategories: () => void;
  onWishlist: () => void;
  onCart: () => void;
  onAccount: () => void;
}

export function MobileBottomNav({
  cartCount,
  wishlistCount,
  activeWishlist,
  onHome,
  onCategories,
  onWishlist,
  onCart,
  onAccount,
}: MobileBottomNavProps) {
  const itemBase =
    'relative flex-1 flex flex-col items-center justify-center py-1 transition-colors cursor-pointer select-none active:scale-95';

  return (
    <nav
      aria-label="মোবাইল নেভিগেশন"
      className="mobile-bottom-nav-fixed md:hidden bg-white dark:bg-[#0A2540] border-t border-[#E2E8F0] dark:border-[#1E3A5F] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom,0px)]"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        zIndex: 60,
        transform: 'translate3d(0, 0, 0)',
        WebkitTransform: 'translate3d(0, 0, 0)',
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      <div className="flex items-center h-[54px] max-w-lg mx-auto px-1">
        {/* 1. হোম */}
        <button
          type="button"
          onClick={onHome}
          className={`${itemBase} ${
            !activeWishlist
              ? 'text-[#003B8E] dark:text-[var(--gold)] font-semibold'
              : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#003B8E]'
          }`}
        >
          <Home className="w-5 h-5 stroke-[1.9]" />
          <span className="text-[10.5px] mt-0.5 tracking-tight">হোম</span>
        </button>

        {/* 2. ক্যাটাগরি */}
        <button
          type="button"
          onClick={onCategories}
          className={`${itemBase} text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#003B8E] dark:hover:text-[var(--gold)]`}
        >
          <LayoutGrid className="w-5 h-5 stroke-[1.9]" />
          <span className="text-[10.5px] mt-0.5 tracking-tight">ক্যাটাগরি</span>
        </button>

        {/* 3. কার্ট */}
        <button
          type="button"
          onClick={onCart}
          className={`${itemBase} text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#003B8E] dark:hover:text-[var(--gold)]`}
        >
          <span className="relative inline-flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 stroke-[1.9]" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#003B8E] dark:bg-[var(--gold)] text-white dark:text-[#111827] text-[10px] font-bold grid place-items-center tabular-nums shadow-sm border border-white dark:border-[#0A2540]">
                {toBengaliDigits(cartCount)}
              </span>
            )}
          </span>
          <span className="text-[10.5px] mt-0.5 tracking-tight">কার্ট</span>
        </button>

        {/* 4. ই-লাইব্রেরী / সংগ্রহ */}
        <button
          type="button"
          onClick={onWishlist}
          className={`${itemBase} ${
            activeWishlist
              ? 'text-[#003B8E] dark:text-[var(--gold)] font-semibold'
              : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#003B8E]'
          }`}
        >
          <span className="relative inline-flex items-center justify-center">
            <BookOpen className="w-5 h-5 stroke-[1.9]" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#B88200] text-white text-[9px] font-bold grid place-items-center tabular-nums border border-white dark:border-[#0A2540]">
                {toBengaliDigits(wishlistCount)}
              </span>
            )}
          </span>
          <span className="text-[10.5px] mt-0.5 tracking-tight">ই-লাইব্রেরী</span>
        </button>

        {/* 5. একাউন্ট */}
        <button
          type="button"
          onClick={onAccount}
          className={`${itemBase} text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#003B8E] dark:hover:text-[var(--gold)]`}
        >
          <User className="w-5 h-5 stroke-[1.9]" />
          <span className="text-[10.5px] mt-0.5 tracking-tight">অ্যাকাউন্ট</span>
        </button>
      </div>
    </nav>
  );
}
