import { useEffect, useState } from 'react';
import { Lock, RotateCcw, Truck, X } from 'lucide-react';
import type { SiteContent, SiteInfo } from '../types';

export type PolicyTab = 'return' | 'shipping' | 'privacy';

interface PolicyModalProps {
  open: boolean;
  initialTab?: PolicyTab;
  siteContent: SiteContent;
  siteInfo: SiteInfo;
  onClose: () => void;
}

export function PolicyModal({
  open,
  initialTab = 'return',
  siteContent,
  siteInfo,
  onClose,
}: PolicyModalProps) {
  const [activeTab, setActiveTab] = useState<PolicyTab>(initialTab);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, initialTab, onClose]);

  if (!open) return null;

  const brandName = siteContent.brand.brandName || 'বর্ণবীজ প্রকাশনী';

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="text-xs font-semibold text-[var(--gold-ink)] mb-1">{brandName}</p>
          <h2 id="policy-modal-title" className="font-display text-2xl sm:text-3xl text-[var(--ink)]">
            প্রকাশনীর নীতিমালা ও শর্তাবলী
          </h2>
        </div>

        {/* Policy Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--line)] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('return')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border cursor-pointer transition-colors ${
              activeTab === 'return'
                ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            রিটার্ন ও রিফান্ড
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shipping')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border cursor-pointer transition-colors ${
              activeTab === 'shipping'
                ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            ডেলিভারি ও পেমেন্ট
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border cursor-pointer transition-colors ${
              activeTab === 'privacy'
                ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            গোপনীয়তা নীতি
          </button>
        </div>

        {/* Policy Body */}
        {activeTab === 'return' && (
          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink)]/90">
            <h3 className="font-display text-xl text-[var(--ink)]">রিটার্ন ও রিফান্ড নীতিমালা</h3>
            <ul className="space-y-2.5 list-disc pl-5">
              <li>
                <strong>৭ দিনের রিপ্লেসমেন্ট সুবিধা:</strong> ডেলিভারি পাওয়ার ৭ দিনের মধ্যে বইয়ে ছাপার ত্রুটি, পাতা ছেঁড়া, বা ভুল বই পাঠানো হয়ে থাকলে আমরা বিনামূল্যে বই পরিবর্তন করে দিই।
              </li>
              <li>
                <strong>রিটার্নের শর্তাবলী:</strong> বইটি অক্ষত ও অব্যবহৃত অবস্থায় থাকতে হবে। ডেলিভারির প্যাকেট খোলার সময় ত্রুটি ধরা পড়লে একটি সংক্ষিপ্ত ছবি বা ভিডিওসহ আমাদের অর্ডার কোড দিয়ে যোগাযোগ করুন।
              </li>
              <li>
                <strong>রিফান্ড প্রক্রিয়া:</strong> অগ্রিম পেমেন্ট করা অর্ডার বাতিল হলে অথবা স্টক না থাকলে ৩ থেকে ৫ কার্যদিবসের মধ্যে বিকাশ, নগদ বা ব্যাংক ট্রান্সফারের মাধ্যমে সম্পূর্ণ টাকা ফেরত দেওয়া হয়।
              </li>
              <li>
                <strong>যোগাযোগ:</strong> যেকোনো রিটার্ন অনুরোধের জন্য কল করুন{' '}
                <span className="font-semibold tabular-nums">{siteInfo.phone}</span> অথবা ইমেইল করুন{' '}
                <span className="font-medium">{siteInfo.email}</span>।
              </li>
            </ul>
          </div>
        )}

        {activeTab === 'shipping' && (
          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink)]/90">
            <h3 className="font-display text-xl text-[var(--ink)]">ডেলিভারি ও পেমেন্ট শর্তাবলী</h3>
            <ul className="space-y-2.5 list-disc pl-5">
              <li>
                <strong>ডেলিভারি চার্জ ও সময়সীমা:</strong> ঢাকার ভেতরে ৳৬০ (১–৩ কার্যদিবস) এবং ঢাকার বাইরে সারা দেশে ৳১২০ (২–৫ কার্যদিবস)। সরাসরি প্রকাশনী থেকে সংগ্রহে কোনো চার্জ নেই।
              </li>
              <li>
                <strong>ফ্রি ডেলিভারি:</strong> একসাথে ৳১,০০০ বা তার বেশি মূল্যের বই অর্ডার করলে সারা দেশে সম্পূর্ণ ফ্রি হোম ডেলিভারি সুবিধা পাওয়া যায়।
              </li>
              <li>
                <strong>কুরিয়ার পার্টনার:</strong> বেশিরভাগ পার্সেল Steadfast Courier-এর মাধ্যমে পাঠানো হয় এবং ডিসপ্যাচের পর কাস্টমার অর্ডার ট্র্যাকিং পেজে ট্র্যাকিং কোড দেখতে পারেন।
              </li>
              <li>
                <strong>পেমেন্ট মাধ্যম:</strong> ক্যাশ অন ডেলিভারি (হাতে পেয়ে মূল্য পরিশোধ), বিকাশ, নগদ এবং কার্ড/ব্যাংক ট্রান্সফার গ্রহণ করা হয়।
              </li>
            </ul>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink)]/90">
            <h3 className="font-display text-xl text-[var(--ink)]">গোপনীয়তা ও তথ্য সুরক্ষা</h3>
            <ul className="space-y-2.5 list-disc pl-5">
              <li>
                <strong>সংগ্রহকৃত তথ্য:</strong> অর্ডার ডেলিভারি, চালান তৈরি ও কাস্টমার সাপোর্টের জন্য আপনার নাম, মোবাইল নম্বর, ঠিকানা এবং ঐচ্ছিক ইমেইল সংগ্রহ করা হয়।
              </li>
              <li>
                <strong>অর্ডার ট্র্যাকিং সুরক্ষা:</strong> পাবলিক অর্ডার ট্র্যাকিংয়ে কোনো ব্যক্তিগত ঠিকানা বা ফোন নম্বর উন্মুক্ত থাকে না; অর্ডার কোড ও মোবাইল নম্বরের এনক্রিপ্টেড যাচাইয়ের মাধ্যমে শুধুমাত্র ডেলিভারির অবস্থা দেখানো হয়।
              </li>
              <li>
                <strong>তথ্য ব্যবহারের সীমাবদ্ধতা:</strong> পাঠকের ব্যক্তিগত তথ্য শুধুমাত্র কুরিয়ার ডেলিভারি ও অর্ডার সংক্রান্ত যোগাযোগেই ব্যবহৃত হয়—কোনো বিজ্ঞাপন বা তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না।
              </li>
            </ul>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--line)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
