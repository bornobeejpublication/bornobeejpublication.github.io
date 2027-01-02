import { useState } from 'react';
import { ExternalLink, MessageCircle, Moon, Phone, Sun, X } from 'lucide-react';
import type { SiteContent, SiteInfo } from '../types';
import { DEFAULT_SITE_CONTENT } from '../lib/defaultSiteContent';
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
  const footerCategories = categories
    .filter((cat) => cat !== siteContent.books.allCategoryLabel)
    .slice(0, 5);

  return (
    <>
      <footer className="mt-8 w-full overflow-hidden bg-[var(--deep)] text-[#d5e2db] border-t-2 border-t-[var(--gold)]/60">
        <div className="max-w-[78rem] mx-auto px-4 sm:px-6 py-5 sm:py-10 lg:py-12 grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 lg:gap-8 text-[11px] sm:text-sm">
          {/* Column 1: Brand */}
          <div className="col-span-2 lg:col-span-1 flex flex-wrap lg:flex-col items-center lg:items-start justify-between gap-2.5 pb-3 lg:pb-0 border-b border-white/10 lg:border-b-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {toggles.showLogoInFooter && (
                <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white p-0.5 sm:p-1 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={brand.logoUrl}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-contain"
                  />
                </span>
              )}
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl text-[var(--gold)] leading-tight truncate">
                  {brand.brandName}
                </div>
                <p className="text-[11px] sm:text-xs text-[#c5d6ce] mt-0.5 truncate">
                  {brand.tagline}
                </p>
              </div>
            </div>
            <PWAInstallButton variant="footer" />
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-display text-[13px] sm:text-base text-[var(--gold)] mb-1.5 sm:mb-3">
              প্রয়োজনীয় লিংক
            </h3>
            <ul className="space-y-1 sm:space-y-2 text-[11.5px] sm:text-sm leading-snug">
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
                    অর্ডার ট্র্যাক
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
                    ব্লগ
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Column 3: Categories (+ Policies on mobile so both columns align neatly down to the divider) */}
          <div>
            <h3 className="font-display text-[13px] sm:text-base text-[var(--gold)] mb-1.5 sm:mb-3">
              বইয়ের বিভাগ
            </h3>
            <ul className="space-y-1 sm:space-y-2 text-[11.5px] sm:text-sm leading-snug">
              {footerCategories.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className="hover:text-[var(--gold)] cursor-pointer text-left"
                  >
                    {cat}
                  </button>
                </li>
              ))}
              {onOpenPolicy && (
                <>
                  <li className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('return')}
                      className="text-[#c5d6ce]/90 hover:text-[var(--gold)] cursor-pointer text-left"
                    >
                      রিটার্ন ও রিফান্ড
                    </button>
                  </li>
                  <li className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('shipping')}
                      className="text-[#c5d6ce]/90 hover:text-[var(--gold)] cursor-pointer text-left"
                    >
                      ডেলিভারি শর্ত
                    </button>
                  </li>
                  <li className="lg:hidden">
                    <button
                      type="button"
                      onClick={() => onOpenPolicy('privacy')}
                      className="text-[#c5d6ce]/90 hover:text-[var(--gold)] cursor-pointer text-left"
                    >
                      গোপনীয়তা নীতি
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Column 4: Contact & Policies */}
          <div
            id="contact"
            className="col-span-2 lg:col-span-1 pt-3 lg:pt-0 border-t border-white/15 lg:border-t-0 space-y-1 sm:space-y-2 text-[11.5px] sm:text-sm leading-snug scroll-mt-20"
          >
            <h3 className="font-display text-[13px] sm:text-base text-[var(--gold)] mb-1 sm:mb-3">
              <span className="lg:hidden">যোগাযোগ</span>
              <span className="hidden lg:inline">যোগাযোগ ও নীতিমালা</span>
            </h3>
            {siteInfo.founder?.trim() && (
              <p className="text-[#f3efe5] font-medium">
                প্রতিষ্ঠাতা-পরিচালক &amp; প্রকাশক: {siteInfo.founder}
              </p>
            )}
            <p className="text-[#c5d6ce]">{siteInfo.address}</p>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 lg:flex-col lg:items-start lg:gap-y-1.5">
              {phoneDigits && (
                <a href={`tel:${phoneDigits}`} className="hover:text-[var(--gold)] tabular-nums">
                  ফোন: {siteInfo.phone}
                </a>
              )}
              {siteInfo.email.includes('@') && (
                <a href={`mailto:${siteInfo.email}`} className="hover:text-[var(--gold)] break-all">
                  {siteInfo.email}
                </a>
              )}
              {siteInfo.facebookName?.trim() && (
                siteInfo.facebookUrl?.trim() ? (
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
                )
              )}
            </div>
            {onOpenPolicy && (
              <div className="hidden lg:flex pt-2 flex-wrap gap-x-3 gap-y-1 text-xs text-[#c5d6ce]/90">
                <button
                  type="button"
                  onClick={() => onOpenPolicy('return')}
                  className="hover:text-[var(--gold)] underline underline-offset-4 cursor-pointer"
                >
                  রিটার্ন ও রিফান্ড
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('shipping')}
                  className="hover:text-[var(--gold)] underline underline-offset-4 cursor-pointer"
                >
                  ডেলিভারি শর্ত
                </button>
                <span aria-hidden="true" className="opacity-40">·</span>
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
          <div className="max-w-[78rem] mx-auto px-4 sm:px-6 pt-2.5 pb-20 md:py-3.5 pr-16 md:pr-6 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#c5d6ce]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <p>{brand.copyrightText || `© ${brand.brandName}`}</p>
              {(() => {
                const creditText =
                  brand.devCreditText?.trim() || DEFAULT_SITE_CONTENT.brand.devCreditText;
                const creditUrlRaw =
                  brand.devCreditUrl?.trim() || DEFAULT_SITE_CONTENT.brand.devCreditUrl;
                const creditUrl = /^https?:\/\//i.test(creditUrlRaw) ? creditUrlRaw : '';
                if (!creditText) return null;
                return (
                  <>
                    <span aria-hidden="true" className="hidden sm:inline opacity-40">·</span>
                    <p className="text-[#c5d6ce]/90">
                      Developed by{' '}
                      {creditUrl ? (
                        <a
                          href={creditUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--gold)] hover:underline underline-offset-4 font-medium"
                        >
                          {creditText}
                        </a>
                      ) : (
                        <span className="text-[var(--gold)] font-medium">{creditText}</span>
                      )}
                    </p>
                  </>
                );
              })()}
            </div>
            <div className="flex items-center gap-4">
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

      {/* Floating Quick Contact Widget (bottom-right to avoid overlapping left-aligned text) */}
      <div className="fixed bottom-[4.5rem] right-3.5 md:bottom-5 md:right-5 z-40 flex flex-col items-end">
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
          className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-[var(--deep)] text-[var(--gold)] border-2 border-[var(--gold)] shadow-xl hover:scale-105 transition-transform grid place-items-center cursor-pointer"
        >
          {contactOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        </button>
      </div>
    </>
  );
}
