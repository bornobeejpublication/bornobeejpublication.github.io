import { FormEvent } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import {
  COVER_COLORS,
  LIMITS,
  type SiteContent,
  type SiteContentToggles,
} from '../types';
import { DEFAULT_LOGO_URL, DEFAULT_SITE_CONTENT } from '../lib/defaultSiteContent';
import { ImagePickerField } from './ImagePickerField';

export type CmsSectionTab =
  | 'cms-brand'
  | 'cms-hero'
  | 'cms-books'
  | 'cms-writers'
  | 'cms-contact'
  | 'cms-ui';

interface SiteInfoDraft {
  about: string;
  email: string;
  phone: string;
  address: string;
  blogUrl: string;
  founder: string;
  facebookName: string;
  facebookUrl: string;
}

interface SiteContentEditorProps {
  section: CmsSectionTab;
  draft: SiteContent;
  infoDraft: SiteInfoDraft;
  busy: boolean;
  onChangeDraft: (next: SiteContent) => void;
  onChangeInfo: (next: SiteInfoDraft) => void;
  onSaveContent: (e: FormEvent) => void;
  onSaveContactAndInfo: (e: FormEvent) => void;
  onResetSection: (section: CmsSectionTab) => void;
}

const inputClass =
  'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';
const groupCardClass =
  'bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4';

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-start justify-between gap-4 py-3 border-b border-[var(--line)] last:border-b-0 cursor-pointer"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium text-[var(--ink)]">{label}</span>
        {hint && <span className="block text-xs text-[var(--muted)] mt-0.5">{hint}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 w-4 h-4 accent-[var(--deep)] shrink-0 cursor-pointer"
      />
    </label>
  );
}

function SectionHeader({
  title,
  description,
  onReset,
}: {
  title: string;
  description: string;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--line)]">
      <div>
        <h3 className="font-display text-2xl sm:text-[1.75rem] text-[var(--ink)]">{title}</h3>
        <p className="text-sm text-[var(--muted)] mt-1">{description}</p>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--gold)] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        ডিফল্টে ফেরান
      </button>
    </div>
  );
}

export function SiteContentEditor({
  section,
  draft,
  infoDraft,
  busy,
  onChangeDraft,
  onChangeInfo,
  onSaveContent,
  onSaveContactAndInfo,
  onResetSection,
}: SiteContentEditorProps) {
  const updateBrand = (patch: Partial<SiteContent['brand']>) =>
    onChangeDraft({ ...draft, brand: { ...draft.brand, ...patch } });
  const updateHero = (patch: Partial<SiteContent['hero']>) =>
    onChangeDraft({ ...draft, hero: { ...draft.hero, ...patch } });
  const updateBooks = (patch: Partial<SiteContent['books']>) =>
    onChangeDraft({ ...draft, books: { ...draft.books, ...patch } });
  const updateWriters = (patch: Partial<SiteContent['writers']>) =>
    onChangeDraft({ ...draft, writers: { ...draft.writers, ...patch } });
  const updateContact = (patch: Partial<SiteContent['contact']>) =>
    onChangeDraft({ ...draft, contact: { ...draft.contact, ...patch } });
  const updateUI = (patch: Partial<SiteContent['ui']>) =>
    onChangeDraft({ ...draft, ui: { ...draft.ui, ...patch } });
  const updateToggle = (key: keyof SiteContentToggles, value: boolean) =>
    onChangeDraft({ ...draft, toggles: { ...draft.toggles, [key]: value } });

  const isContact = section === 'cms-contact';

  return (
    <form
      onSubmit={isContact ? onSaveContactAndInfo : onSaveContent}
      className="max-w-4xl space-y-6 pb-10"
    >
      {section === 'cms-brand' && (
        <>
          <SectionHeader
            title="ব্র্যান্ড ও হেডার"
            description="প্রকাশনীর নাম, লোগো, ব্রাউজার টাইটেল, মেনু লিঙ্ক ও ফুটারের কপিরাইট লেখা পরিবর্তন করুন।"
            onReset={() => onResetSection('cms-brand')}
          />

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">মূল পরিচয় ও লোগো</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cms-brand-name" className={labelClass}>
                  প্রকাশনীর নাম
                </label>
                <input
                  id="cms-brand-name"
                  maxLength={LIMITS.cmsBrandName}
                  value={draft.brand.brandName}
                  onChange={(e) => updateBrand({ brandName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-brand-tagline" className={labelClass}>
                  স্লোগান / ট্যাগলাইন
                </label>
                <input
                  id="cms-brand-tagline"
                  maxLength={LIMITS.cmsTagline}
                  value={draft.brand.tagline}
                  onChange={(e) => updateBrand({ tagline: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <ImagePickerField
              id="cms-logo-url"
              label="প্রকাশনীর লোগো"
              value={draft.brand.logoUrl}
              onChange={(nextUrl) => updateBrand({ logoUrl: nextUrl || DEFAULT_LOGO_URL })}
              preset="logo"
              maxLength={LIMITS.cmsLogoUrl}
              allowAssetPaths
              helperText="হেডার, “আমাদের কথা”, ফুটার ও লগইন ডায়ালগে এই লোগোটি দেখাবে।"
              extraAction={
                <button
                  type="button"
                  onClick={() => updateBrand({ logoUrl: DEFAULT_LOGO_URL })}
                  className="px-2.5 py-1.5 text-xs border border-[var(--line)] hover:border-[var(--gold)] text-[var(--ink)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  অফিসিয়াল লোগো বসান
                </button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="cms-page-title" className={labelClass}>
                  ব্রাউজার ট্যাব টাইটেল
                </label>
                <input
                  id="cms-page-title"
                  maxLength={LIMITS.cmsPageTitle}
                  value={draft.brand.pageTitle}
                  onChange={(e) => updateBrand({ pageTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-copyright" className={labelClass}>
                  ফুটার কপিরাইট লেখা
                </label>
                <input
                  id="cms-copyright"
                  maxLength={LIMITS.cmsCopyright}
                  value={draft.brand.copyrightText}
                  onChange={(e) => updateBrand({ copyrightText: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="cms-dev-credit" className={labelClass}>
                  ডেভেলপার ক্রেডিট নাম (Developed by ...)
                </label>
                <input
                  id="cms-dev-credit"
                  maxLength={LIMITS.cmsDevCredit}
                  value={draft.brand.devCreditText ?? ''}
                  onChange={(e) => updateBrand({ devCreditText: e.target.value })}
                  placeholder="Bornobeej Tech"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-dev-url" className={labelClass}>
                  ডেভেলপার ক্রেডিট হাইপারলিংক (URL)
                </label>
                <input
                  id="cms-dev-url"
                  maxLength={LIMITS.cmsDevUrl}
                  value={draft.brand.devCreditUrl ?? ''}
                  onChange={(e) => updateBrand({ devCreditUrl: e.target.value })}
                  placeholder="https://bornobeejpublication.github.io"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">মেনু ও বোতামের লেখা</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="cms-nav-books" className={labelClass}>বই মেনু</label>
                <input
                  id="cms-nav-books"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.navBooks}
                  onChange={(e) => updateBrand({ navBooks: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-nav-writers" className={labelClass}>লেখক মেনু</label>
                <input
                  id="cms-nav-writers"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.navWriters}
                  onChange={(e) => updateBrand({ navWriters: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-nav-about" className={labelClass}>আমাদের কথা মেনু</label>
                <input
                  id="cms-nav-about"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.navAbout}
                  onChange={(e) => updateBrand({ navAbout: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-nav-contact" className={labelClass}>যোগাযোগ মেনু</label>
                <input
                  id="cms-nav-contact"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.navContact}
                  onChange={(e) => updateBrand({ navContact: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cms-btn-login" className={labelClass}>লগইন বোতাম (লগআউট অবস্থায়)</label>
                <input
                  id="cms-btn-login"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.loginButton}
                  onChange={(e) => updateBrand({ loginButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-btn-admin" className={labelClass}>বোতাম (অ্যাডমিন অবস্থায়)</label>
                <input
                  id="cms-btn-admin"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.adminButton}
                  onChange={(e) => updateBrand({ adminButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-btn-mod" className={labelClass}>বোতাম (মডারেটর অবস্থায়)</label>
                <input
                  id="cms-btn-mod"
                  maxLength={LIMITS.cmsNavLabel}
                  value={draft.brand.moderatorButton}
                  onChange={(e) => updateBrand({ moderatorButton: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">লোগো কোথায় দেখাবে</h4>
            <div className="divide-y divide-[var(--line)]">
              <ToggleRow
                id="tog-logo-header"
                label="হেডারে লোগো দেখান"
                checked={draft.toggles.showLogoInHeader}
                onChange={(v) => updateToggle('showLogoInHeader', v)}
              />
              <ToggleRow
                id="tog-logo-about"
                label="“আমাদের কথা” সেকশনে লোগো দেখান"
                checked={draft.toggles.showLogoInAbout}
                onChange={(v) => updateToggle('showLogoInAbout', v)}
              />
              <ToggleRow
                id="tog-logo-footer"
                label="ফুটারে লোগো দেখান"
                checked={draft.toggles.showLogoInFooter}
                onChange={(v) => updateToggle('showLogoInFooter', v)}
              />
            </div>
          </div>
        </>
      )}

      {section === 'cms-hero' && (
        <>
          <SectionHeader
            title="হিরো সেকশন"
            description="মূল ব্যানারের শিরোনাম, উপশিরোনাম, বোতাম ও পাশের তিনটি বইয়ের প্রচ্ছদের লেখা ও রঙ সম্পাদনা করুন।"
            onReset={() => onResetSection('cms-hero')}
          />

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">প্রধান লেখা ও বোতাম</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cms-hero-l1" className={labelClass}>শিরোনাম — প্রথম লাইন</label>
                <input
                  id="cms-hero-l1"
                  maxLength={LIMITS.cmsHeroLine}
                  value={draft.hero.headlineLine1}
                  onChange={(e) => updateHero({ headlineLine1: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-hero-l2" className={labelClass}>শিরোনাম — দ্বিতীয় লাইন</label>
                <input
                  id="cms-hero-l2"
                  maxLength={LIMITS.cmsHeroLine}
                  value={draft.hero.headlineLine2}
                  onChange={(e) => updateHero({ headlineLine2: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cms-hero-sub" className={labelClass}>উপশিরোনাম / পরিচিতি</label>
              <textarea
                id="cms-hero-sub"
                rows={3}
                maxLength={LIMITS.cmsHeroSubtitle}
                value={draft.hero.subtitle}
                onChange={(e) => updateHero({ subtitle: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="max-w-xs">
              <label htmlFor="cms-hero-cta" className={labelClass}>প্রধান বোতামের লেখা</label>
              <input
                id="cms-hero-cta"
                maxLength={LIMITS.cmsCta}
                value={draft.hero.ctaLabel}
                onChange={(e) => updateHero({ ctaLabel: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">তিনটি প্রদর্শনী বইয়ের প্রচ্ছদ</h4>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.toggles.showHeroStack}
                  onChange={(e) => updateToggle('showHeroStack', e.target.checked)}
                  className="accent-[var(--deep)] cursor-pointer"
                />
                <span>ব্যানারে বইয়ের প্রচ্ছদ দেখান</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
              {([
                { idx: 1, title: 'বাম প্রচ্ছদ', labelKey: 'stack1Label', colorKey: 'stack1Color' },
                { idx: 2, title: 'মাঝের প্রধান প্রচ্ছদ', labelKey: 'stack2Label', colorKey: 'stack2Color' },
                { idx: 3, title: 'ডান প্রচ্ছদ', labelKey: 'stack3Label', colorKey: 'stack3Color' },
              ] as const).map((card) => (
                <div key={card.idx} className="p-4 border border-[var(--line)] bg-[var(--bg)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--muted)]">{card.title}</span>
                    <span
                      className="w-6 h-8 border border-[var(--gold)]/80 rounded-[2px]"
                      style={{ backgroundColor: draft.hero[card.colorKey] }}
                    />
                  </div>
                  <input
                    maxLength={LIMITS.cmsStackLabel}
                    value={draft.hero[card.labelKey]}
                    onChange={(e) => updateHero({ [card.labelKey]: e.target.value })}
                    aria-label={`${card.title} লেখা`}
                    className={inputClass}
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COVER_COLORS.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        title={sw.label}
                        onClick={() => updateHero({ [card.colorKey]: sw.hex })}
                        className={`w-6 h-6 rounded-[2px] border cursor-pointer ${
                          draft.hero[card.colorKey].toLowerCase() === sw.hex.toLowerCase()
                            ? 'ring-2 ring-[var(--gold)] border-[var(--gold)]'
                            : 'border-black/20'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {section === 'cms-books' && (
        <>
          <SectionHeader
            title="বইয়ের লেখা ও ডায়ালগ"
            description="বইয়ের তালিকা, সার্চ বক্স, ফিল্টার ও বইয়ের বিস্তারিত পপআপের প্রতিটি শব্দ পরিবর্তন করুন।"
            onReset={() => onResetSection('cms-books')}
          />

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">তালিকা সেকশনের লেখা</h4>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.toggles.showBooksSection}
                  onChange={(e) => updateToggle('showBooksSection', e.target.checked)}
                  className="accent-[var(--deep)] cursor-pointer"
                />
                <span>বই সেকশন দেখান</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>সেকশন শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.books.heading}
                  onChange={(e) => updateBooks({ heading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ব্যবস্থাপনা বোতাম (অ্যাডমিন/মডারেটর)</label>
                <input
                  maxLength={LIMITS.cmsManageButton}
                  value={draft.books.manageButton}
                  onChange={(e) => updateBooks({ manageButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সার্চ বক্সের প্লেসহোল্ডার</label>
                <input
                  maxLength={LIMITS.cmsPlaceholder}
                  value={draft.books.searchPlaceholder}
                  onChange={(e) => updateBooks({ searchPlaceholder: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>“সব” ফিল্টারের নাম</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.books.allCategoryLabel}
                  onChange={(e) => updateBooks({ allCategoryLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>খালি সার্চ বার্তা</label>
                <input
                  maxLength={LIMITS.cmsEmptyLong}
                  value={draft.books.emptyMessage}
                  onChange={(e) => updateBooks({ emptyMessage: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ফিল্টার রিসেট বোতাম</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.books.resetFilterLabel}
                  onChange={(e) => updateBooks({ resetFilterLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">বইয়ের বিস্তারিত ডায়ালগ</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>সম্পাদকের নোট শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.books.editorNoteHeading}
                  onChange={(e) => updateBooks({ editorNoteHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>“বিস্তারিত পড়ুন” বোতাম</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.books.readMoreLabel}
                  onChange={(e) => updateBooks({ readMoreLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সংরক্ষণ বোতাম</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.books.saveBookmarkLabel}
                  onChange={(e) => updateBooks({ saveBookmarkLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সংরক্ষিত অবস্থার লেখা</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.books.savedBookmarkLabel}
                  onChange={(e) => updateBooks({ savedBookmarkLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>পৃষ্ঠা শব্দের লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.books.pagesSuffix}
                  onChange={(e) => updateBooks({ pagesSuffix: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ISBN লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.books.isbnLabel}
                  onChange={(e) => updateBooks({ isbnLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সম্পাদনা বোতাম</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.books.editBookLabel}
                  onChange={(e) => updateBooks({ editBookLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>বন্ধ বোতাম</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.books.closeLabel}
                  onChange={(e) => updateBooks({ closeLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {section === 'cms-writers' && (
        <>
          <SectionHeader
            title="লেখক ও প্রোফাইল পাতা"
            description="লেখক তালিকা এবং প্রতিটি লেখকের আলাদা প্রোফাইল পাতার সমস্ত শিরোনাম ও লেবেল সম্পাদনা করুন।"
            onReset={() => onResetSection('cms-writers')}
          />

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">লেখক তালিকা</h4>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.toggles.showWritersSection}
                  onChange={(e) => updateToggle('showWritersSection', e.target.checked)}
                  className="accent-[var(--deep)] cursor-pointer"
                />
                <span>লেখক সেকশন দেখান</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>সেকশন শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.writers.heading}
                  onChange={(e) => updateWriters({ heading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ব্যবস্থাপনা বোতাম</label>
                <input
                  maxLength={LIMITS.cmsManageButton}
                  value={draft.writers.manageButton}
                  onChange={(e) => updateWriters({ manageButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>“প্রোফাইল দেখুন” লিঙ্ক</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.viewProfileLabel}
                  onChange={(e) => updateWriters({ viewProfileLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>বইয়ের তালিকা লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.writers.booksPrefix}
                  onChange={(e) => updateWriters({ booksPrefix: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>বই না থাকলে লেখা</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.noBooksLabel}
                  onChange={(e) => updateWriters({ noBooksLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">প্রোফাইল পাতার তথ্যসারণি ও শিরোনাম</h4>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.toggles.showAwardsAndNotable}
                  onChange={(e) => updateToggle('showAwardsAndNotable', e.target.checked)}
                  className="accent-[var(--deep)] cursor-pointer"
                />
                <span>পুরস্কার ও রচনা দেখান</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>ফিরে যাওয়ার বোতাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.backLabel}
                  onChange={(e) => updateWriters({ backLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>লিঙ্ক কপি বোতাম</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.writers.copyLinkLabel}
                  onChange={(e) => updateWriters({ copyLinkLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>কপি সফল লেখা</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.copiedLinkLabel}
                  onChange={(e) => updateWriters({ copiedLinkLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>প্রোফাইল সম্পাদনা বোতাম</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.editProfileLabel}
                  onChange={(e) => updateWriters({ editProfileLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সংক্ষিপ্ত পরিচিতি শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.summaryHeading}
                  onChange={(e) => updateWriters({ summaryHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>জন্ম তারিখ লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.birthDateLabel}
                  onChange={(e) => updateWriters({ birthDateLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>জন্মস্থান লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.birthPlaceLabel}
                  onChange={(e) => updateWriters({ birthPlaceLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>মৃত্যু লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.deathDateLabel}
                  onChange={(e) => updateWriters({ deathDateLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সময়কাল লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.eraLabel}
                  onChange={(e) => updateWriters({ eraLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>পরিচয় লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.roleLabel}
                  onChange={(e) => updateWriters({ roleLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>প্রকাশিত বই লেবেল</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.publishedCountLabel}
                  onChange={(e) => updateWriters({ publishedCountLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>জীবনী শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.writers.bioHeading}
                  onChange={(e) => updateWriters({ bioHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>“বিস্তারিত পড়ুন”</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.expandBioLabel}
                  onChange={(e) => updateWriters({ expandBioLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>“সংক্ষিপ্ত করুন”</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.writers.collapseBioLabel}
                  onChange={(e) => updateWriters({ collapseBioLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সম্মাননা শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.awardsHeading}
                  onChange={(e) => updateWriters({ awardsHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>উল্লেখযোগ্য রচনা শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.notableWorksHeading}
                  onChange={(e) => updateWriters({ notableWorksHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>লেখকের বই শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.writers.writerBooksHeading}
                  onChange={(e) => updateWriters({ writerBooksHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>লেখকের বই না থাকলে বার্তা</label>
                <input
                  maxLength={LIMITS.cmsEmptyMed}
                  value={draft.writers.emptyWriterBooksMessage}
                  onChange={(e) => updateWriters({ emptyWriterBooksMessage: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">ডানপাশের সার্চ ও নোট প্যানেল</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>সার্চ শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.searchHeading}
                  onChange={(e) => updateWriters({ searchHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সার্চ প্লেসহোল্ডার</label>
                <input
                  maxLength={LIMITS.cmsPlaceholder}
                  value={draft.writers.searchPlaceholder}
                  onChange={(e) => updateWriters({ searchPlaceholder: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ফলাফল না পেলে বার্তা</label>
                <input
                  maxLength={LIMITS.cmsEmptyShort}
                  value={draft.writers.emptySearchMessage}
                  onChange={(e) => updateWriters({ emptySearchMessage: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>নিচের লিঙ্ক লেখা</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.writers.sideNoteLinkLabel}
                  onChange={(e) => updateWriters({ sideNoteLinkLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>সাইড নোটের বিবরণ</label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.cmsSideNote}
                  value={draft.writers.sideNoteText}
                  onChange={(e) => updateWriters({ sideNoteText: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {section === 'cms-contact' && (
        <>
          <SectionHeader
            title="আমাদের কথা ও যোগাযোগ"
            description="প্রকাশনীর বিবরণ, ইমেইল, ফোন, ঠিকানা, ব্লগ লিঙ্ক এবং এই সেকশনের প্রতিটি শিরোনাম এক জায়গা থেকে পরিবর্তন করুন।"
            onReset={() => onResetSection('cms-contact')}
          />

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">আমাদের কথা</h4>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.toggles.showAboutSection}
                  onChange={(e) => updateToggle('showAboutSection', e.target.checked)}
                  className="accent-[var(--deep)] cursor-pointer"
                />
                <span>সেকশনটি দেখান</span>
              </label>
            </div>
            <div>
              <label className={labelClass}>শিরোনাম</label>
              <input
                maxLength={LIMITS.cmsHeading}
                value={draft.contact.aboutHeading}
                onChange={(e) => updateContact({ aboutHeading: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="cms-site-about" className={labelClass}>
                প্রকাশনীর পরিচয়, শুরুর গল্প ও লক্ষ্য *
              </label>
              <textarea
                id="cms-site-about"
                required
                rows={5}
                maxLength={LIMITS.siteAbout}
                value={infoDraft.about}
                onChange={(e) => onChangeInfo({ ...infoDraft, about: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className={groupCardClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-lg text-[var(--gold-ink)]">যোগাযোগ ও ব্লগ</h4>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.toggles.showContactSection}
                    onChange={(e) => updateToggle('showContactSection', e.target.checked)}
                    className="accent-[var(--deep)] cursor-pointer"
                  />
                  <span>যোগাযোগ দেখান</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.toggles.showBlogButton}
                    onChange={(e) => updateToggle('showBlogButton', e.target.checked)}
                    className="accent-[var(--deep)] cursor-pointer"
                  />
                  <span>ব্লগ বোতাম দেখান</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>যোগাযোগ শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.contact.contactHeading}
                  onChange={(e) => updateContact({ contactHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ব্লগ বোতামের লেখা</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.contact.blogButtonLabel}
                  onChange={(e) => updateContact({ blogButtonLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ইমেইল লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.contact.emailLabel}
                  onChange={(e) => updateContact({ emailLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-email" className={labelClass}>ইমেইল ঠিকানা</label>
                <input
                  id="cms-site-email"
                  maxLength={LIMITS.siteEmail}
                  value={infoDraft.email}
                  onChange={(e) => onChangeInfo({ ...infoDraft, email: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ফোন লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.contact.phoneLabel}
                  onChange={(e) => updateContact({ phoneLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-phone" className={labelClass}>ফোন নম্বর</label>
                <input
                  id="cms-site-phone"
                  maxLength={LIMITS.sitePhone}
                  value={infoDraft.phone}
                  onChange={(e) => onChangeInfo({ ...infoDraft, phone: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ঠিকানা লেবেল</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.contact.addressLabel}
                  onChange={(e) => updateContact({ addressLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-address" className={labelClass}>অফিসের ঠিকানা</label>
                <input
                  id="cms-site-address"
                  maxLength={LIMITS.siteAddress}
                  value={infoDraft.address}
                  onChange={(e) => onChangeInfo({ ...infoDraft, address: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-founder" className={labelClass}>
                  প্রতিষ্ঠাতা-পরিচালক & প্রকাশক
                </label>
                <input
                  id="cms-site-founder"
                  maxLength={LIMITS.siteFounder}
                  value={infoDraft.founder}
                  onChange={(e) => onChangeInfo({ ...infoDraft, founder: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-fb-name" className={labelClass}>ফেইসবুক পেজের নাম</label>
                <input
                  id="cms-site-fb-name"
                  maxLength={LIMITS.siteFacebookName}
                  value={infoDraft.facebookName}
                  onChange={(e) => onChangeInfo({ ...infoDraft, facebookName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-fb-url" className={labelClass}>
                  ফেইসবুক পেজের লিঙ্ক (URL, ঐচ্ছিক)
                </label>
                <input
                  id="cms-site-fb-url"
                  type="url"
                  maxLength={LIMITS.siteFacebookUrl}
                  placeholder="https://facebook.com/..."
                  value={infoDraft.facebookUrl}
                  onChange={(e) => onChangeInfo({ ...infoDraft, facebookUrl: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="cms-site-blog" className={labelClass}>ব্লগের লিঙ্ক (URL)</label>
                <input
                  id="cms-site-blog"
                  type="url"
                  maxLength={LIMITS.blogUrl}
                  placeholder="https://bornobeejpublications.blogspot.com/"
                  value={infoDraft.blogUrl}
                  onChange={(e) => onChangeInfo({ ...infoDraft, blogUrl: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {section === 'cms-ui' && (
        <>
          <SectionHeader
            title="লগইন, ফুটার ও সেকশন টগল"
            description="লগইন ডায়ালগ, অ্যাকাউন্ট পপআপ, থিম/ফুটার লেখা ও পুরো ওয়েবসাইটের সেকশন দেখানো বা লুকানোর সুইচ।"
            onReset={() => onResetSection('cms-ui')}
          />

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">লগইন ও অ্যাকাউন্ট ডায়ালগ</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>লগইন শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsHeading}
                  value={draft.ui.loginModalTitle}
                  onChange={(e) => updateUI({ loginModalTitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Google লগইন বোতাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.ui.googleLoginButton}
                  onChange={(e) => updateUI({ googleLoginButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>লগইন বিবরণ</label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.cmsModalSubtitle}
                  value={draft.ui.loginModalSubtitle}
                  onChange={(e) => updateUI({ loginModalSubtitle: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>অননুমোদিত ইমেইলের সতর্কবার্তা</label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.cmsUnauthorized}
                  value={draft.ui.unauthorizedMessage}
                  onChange={(e) => updateUI({ unauthorizedMessage: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>যাচাইকালীন লেখা</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.ui.verifyingLoginLabel}
                  onChange={(e) => updateUI({ verifyingLoginLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>সংরক্ষিত বই শিরোনাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.ui.savedBooksHeading}
                  onChange={(e) => updateUI({ savedBooksHeading: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>সংরক্ষিত বই খালি থাকলে বার্তা</label>
                <input
                  maxLength={LIMITS.cmsEmptyMed}
                  value={draft.ui.emptyBookmarksMessage}
                  onChange={(e) => updateUI({ emptyBookmarksMessage: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>অ্যাডমিন প্যানেল বোতাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.ui.adminPanelButton}
                  onChange={(e) => updateUI({ adminPanelButton: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>মডারেটর প্যানেল বোতাম</label>
                <input
                  maxLength={LIMITS.cmsLongLabel}
                  value={draft.ui.moderatorPanelButton}
                  onChange={(e) => updateUI({ moderatorPanelButton: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">পদবি, থিম ও ফুটার লেখা</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelClass}>প্রধান অ্যাডমিন পদবি</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.ui.primaryAdminLabel}
                  onChange={(e) => updateUI({ primaryAdminLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>অ্যাডমিন পদবি</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.ui.adminRoleLabel}
                  onChange={(e) => updateUI({ adminRoleLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>মডারেটর পদবি</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.ui.moderatorRoleLabel}
                  onChange={(e) => updateUI({ moderatorRoleLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>ফুটার সম্পাদনা লিঙ্ক</label>
                <input
                  maxLength={LIMITS.cmsMedLabel}
                  value={draft.ui.footerEditLabel}
                  onChange={(e) => updateUI({ footerEditLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>আলো মোড</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.ui.lightModeLabel}
                  onChange={(e) => updateUI({ lightModeLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>অন্ধকার মোড</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.ui.darkModeLabel}
                  onChange={(e) => updateUI({ darkModeLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>লগআউট বোতাম</label>
                <input
                  maxLength={LIMITS.cmsShortLabel}
                  value={draft.ui.logoutLabel}
                  onChange={(e) => updateUI({ logoutLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className={groupCardClass}>
            <h4 className="font-display text-lg text-[var(--gold-ink)]">সমস্ত সেকশন দেখান / লুকান</h4>
            <div className="divide-y divide-[var(--line)]">
              <ToggleRow
                id="all-tog-hero"
                label="হিরো ব্যানারে তিনটি বইয়ের প্রচ্ছদ"
                checked={draft.toggles.showHeroStack}
                onChange={(v) => updateToggle('showHeroStack', v)}
              />
              <ToggleRow
                id="all-tog-books"
                label="বইয়ের তালিকা সেকশন"
                checked={draft.toggles.showBooksSection}
                onChange={(v) => updateToggle('showBooksSection', v)}
              />
              <ToggleRow
                id="all-tog-writers"
                label="লেখক পরিচিতি সেকশন"
                checked={draft.toggles.showWritersSection}
                onChange={(v) => updateToggle('showWritersSection', v)}
              />
              <ToggleRow
                id="all-tog-about"
                label="আমাদের কথা সেকশন"
                checked={draft.toggles.showAboutSection}
                onChange={(v) => updateToggle('showAboutSection', v)}
              />
              <ToggleRow
                id="all-tog-contact"
                label="যোগাযোগ সেকশন"
                checked={draft.toggles.showContactSection}
                onChange={(v) => updateToggle('showContactSection', v)}
              />
              <ToggleRow
                id="all-tog-blog"
                label="ব্লগ বোতাম"
                checked={draft.toggles.showBlogButton}
                onChange={(v) => updateToggle('showBlogButton', v)}
              />
              <ToggleRow
                id="all-tog-awards"
                label="লেখক প্রোফাইলে সম্মাননা ও উল্লেখযোগ্য রচনা"
                checked={draft.toggles.showAwardsAndNotable}
                onChange={(v) => updateToggle('showAwardsAndNotable', v)}
              />
            </div>
          </div>
        </>
      )}

      <div className="sticky bottom-0 -mx-1 px-4 py-3 bg-[var(--surface)]/95 backdrop-blur-sm border border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--muted)]">
          সংরক্ষণ করার সঙ্গে সঙ্গেই মূল ওয়েবসাইটে পরিবর্তনগুলো দেখা যাবে।
        </p>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60 font-medium whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          {busy ? 'সংরক্ষণ হচ্ছে…' : 'পরিবর্তন সংরক্ষণ করুন'}
        </button>
      </div>
    </form>
  );
}

export function resetCmsSectionDraft(current: SiteContent, section: CmsSectionTab): SiteContent {
  const d = DEFAULT_SITE_CONTENT;
  switch (section) {
    case 'cms-brand':
      return {
        ...current,
        brand: { ...d.brand },
        toggles: {
          ...current.toggles,
          showLogoInHeader: d.toggles.showLogoInHeader,
          showLogoInAbout: d.toggles.showLogoInAbout,
          showLogoInFooter: d.toggles.showLogoInFooter,
        },
      };
    case 'cms-hero':
      return {
        ...current,
        hero: { ...d.hero },
        toggles: { ...current.toggles, showHeroStack: d.toggles.showHeroStack },
      };
    case 'cms-books':
      return {
        ...current,
        books: { ...d.books },
        toggles: { ...current.toggles, showBooksSection: d.toggles.showBooksSection },
      };
    case 'cms-writers':
      return {
        ...current,
        writers: { ...d.writers },
        toggles: {
          ...current.toggles,
          showWritersSection: d.toggles.showWritersSection,
          showAwardsAndNotable: d.toggles.showAwardsAndNotable,
        },
      };
    case 'cms-contact':
      return {
        ...current,
        contact: { ...d.contact },
        toggles: {
          ...current.toggles,
          showAboutSection: d.toggles.showAboutSection,
          showContactSection: d.toggles.showContactSection,
          showBlogButton: d.toggles.showBlogButton,
        },
      };
    case 'cms-ui':
      return {
        ...current,
        ui: { ...d.ui },
        toggles: { ...d.toggles },
      };
  }
}
