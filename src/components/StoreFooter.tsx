import { useState } from 'react';
import { ExternalLink, MessageCircle, Moon, Phone, Sun, X } from 'lucide-react';
import type { SiteContent, SiteInfo } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import type { PolicyTab } from './PolicyModal';

interface StoreFooterProps {
  siteContent: SiteContent;
  siteInfo: SiteInfo;
  categories: string[];
  darkMode: boolean;
  isAdmin: boolean;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  onSelectCategory: (cat: string) => void;
  onNavigateSection: (id: string) => void;
  onOpenManuscript: () => void;
  onOpenOrderTrack?: () => void;
  onOpenPolicy?: (tab: PolicyTab) => void;
}

export function StoreFooter({
  siteContent,
  siteInfo,
  categories,
  darkMode,
  isAdmin,
  onToggleTheme,
  onOpenAdmin,
  onSelectCategory,
  onNavigateSection,
  onOpenManuscript,
  onOpenOrderTrack,
  onOpenPolicy,
}: StoreFooterProps) {
  const { brand, ui, toggles } = siteContent;
  const phoneDigits = (siteInfo.phone || '01330950771').replace(/[^\d]/g, '');
  const waNumber = phoneDigits.startsWith('880')
    ? phoneDigits
    : phoneDigits.startsWith('0')
      ? `88${phoneDigits}`
      : `880${phoneDigits}`;

  const [contactOpen, setContactOpen] = useState(false);

  return (
    <>
      <footer className="mt-8 w-full overflow-hidden bg-[var(--deep)] text-[#d5e2db] border-t-2 border-t-[var(--gold)]/60">
        <div className="max-w-[78rem] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          {/* Column 1: Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {toggles.showLogoInFooter && (
                <span className="w-11 h-11 rounded-full bg-white p-1 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={brand.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-contain"
                  />
                </span>
              )}
              <div>
                <div className="font-display text-xl text-[var(--gold)] leading-tight">
                  {brand.brandName}
                </div>
                <p className="text-xs text-[#c5d6ce] mt-0.5">{brand.tagline}</p>
              </div>
            </div>
            {siteInfo.founder?.trim() && (
              <p className="text-xs text-[#c5d6ce]/90 leading-relaxed">
                প্রতিষ্ঠাতা-পরিচালক &amp; প্রকাশক: {siteInfo.founder}
              </p>
            )}
            <div className="pt-1">
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-display text-base text-[var(--gold)] mb-3">প্রয়োজনীয় লিংক</h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('books')}
                  className="hover:text-[var(--gold)] cursor-pointer"
                >
                  {brand.navBooks}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('writers')}
                  className="hover:text-[var(--gold)] cursor-pointer"
                >
                  {brand.navWriters}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenManuscript}
                  className="hover:text-[var(--gold)] cursor-pointer"
                >
                  পাণ্ডুলিপি জমা দিন
                </button>
              </li>
              {onOpenOrderTrack && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenOrderTrack}
                    className="hover:text-[var(--gold)] cursor-pointer"
                  >
                    অর্ডার ট্র্যাক করুন
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('about')}
                  className="hover:text-[var(--gold)] cursor-pointer"
                >
                  {brand.navAbout}
                </button>
              </li>
              {toggles.showBlogButton && siteInfo.blogUrl && (
                <li>
                  <a
                    href={siteInfo.blogUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--gold)]"
                  >
                    প্রকাশনীর ব্লগ
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Categories */}
          <div>
            <h3 className="font-display text-base text-[var(--gold)] mb-3">বইয়ের বিভাগ</h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className="hover:text-[var(--gold)] cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact & Policies */}
          <div className="space-y-2 text-xs sm:text-sm">
            <h3 className="font-display text-base text-[var(--gold)] mb-3">যোগাযোগ ও নীতিমালা</h3>
            <p className="text-[#c5d6ce]">{siteInfo.address}</p>
            {phoneDigits && (
              <p>
                <a href={`tel:${phoneDigits}`} className="hover:text-[var(--gold)] tabular-nums">
                  ফোন: {siteInfo.phone}
                </a>
              </p>
            )}
            {siteInfo.email.includes('@') && (
              <p className="break-all">
                <a href={`mailto:${siteInfo.email}`} className="hover:text-[var(--gold)]">
                  {siteInfo.email}
                </a>
              </p>
            )}
            {siteInfo.facebookName?.trim() && (
              <p>
                {siteInfo.facebookUrl?.trim() ? (
                  <a
                    href={siteInfo.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[var(--gold)]"
                  >
                    ফেইসবুক: {siteInfo.facebookName}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span>ফেইসবুক: {siteInfo.facebookName}</span>
                )}
              </p>
            )}
            <p className="text-[11px] text-[#c5d6ce]/80 pt-1">
              ঢাকার ভেতরে ডেলিভারি ৳৬০ · ঢাকার বাইরে ৳১২০
            </p>
            {onOpenPolicy && (
              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenPolicy('return')}
                  className="hover:text-[var(--gold)] underline underline-offset-4 cursor-pointer"
                >
                  রিটার্ন ও রিফান্ড নীতিমালা
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('shipping')}
                  className="hover:text-[var(--gold)] underline underline-offset-4 cursor-pointer"
                >
                  ডেলিভারি ও পেমেন্ট শর্ত
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('privacy')}
                  className="hover:text-[var(--gold)] underline underline-offset-4 cursor-pointer"
                >
                  গোপনীয়তা নীতি
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-[78rem] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#c5d6ce]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p>{brand.copyrightText || `© ${brand.brandName}`}</p>
              {brand.devCreditText && (
                <>
                  <span className="text-white/30" aria-hidden="true">|</span>
                  <span className="text-[#c5d6ce]">
                    Developed by{' '}
                    <a
                      href={brand.devCreditUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--gold)] hover:underline font-medium inline-flex items-center gap-1"
                    >
                      {brand.devCreditText}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-[var(--gold)] transition-colors cursor-pointer"
                >
                  {ui.footerEditLabel}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 hover:text-[var(--gold)] transition-colors cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {darkMode ? ui.lightModeLabel : ui.darkModeLabel}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Quick Contact Widget */}
      <div className="fixed bottom-20 left-4 md:bottom-5 md:left-5 z-40">
        {contactOpen && (
          <div className="mb-2.5 w-60 bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-2 border-t-[var(--gold)] shadow-2xl p-3.5 space-y-2 modal-panel">
            <p className="font-display text-sm text-[var(--ink)]">সরাসরি যোগাযোগ</p>
            <a
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                'আসসালামু আলাইকুম, বর্ণবীজ প্রকাশনীর বই সম্পর্কে জানতে চাই।',
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] rounded-[2px]"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[var(--gold)]" />
              হোয়াটসঅ্যাপে মেসেজ
            </a>
            <a
              href={`tel:${phoneDigits}`}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" />
              {siteInfo.phone}
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={() => setContactOpen((prev) => !prev)}
          aria-label={contactOpen ? 'যোগাযোগ মেনু বন্ধ করুন' : 'সরাসরি যোগাযোগ করুন'}
          className="w-12 h-12 rounded-full bg-[var(--deep)] text-[var(--gold)] border-2 border-[var(--gold)] shadow-xl hover:scale-105 transition-transform grid place-items-center cursor-pointer"
        >
          {contactOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        </button>
      </div>
    </>
  );
}
