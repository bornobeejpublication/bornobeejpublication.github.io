import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Feather,
  Globe,
  LayoutTemplate,
  Mail,
  Pencil,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AccessRole,
  AccessRoleType,
  ADMIN_EMAIL,
  Book,
  COVER_COLORS,
  DEFAULT_CATEGORIES,
  LIMITS,
  SiteContent,
  SiteInfo,
  Writer,
} from '../types';
import {
  fetchAccessRoles,
  removeAccessRole,
  removeBook,
  removeWriter,
  saveAccessRole,
  saveBook,
  saveSiteContent,
  saveSiteInfo,
  saveWriter,
  seedStarterCatalog,
} from '../lib/catalogService';
import { DEFAULT_LOGO_URL } from '../lib/defaultSiteContent';
import {
  type CmsSectionTab,
  resetCmsSectionDraft,
  SiteContentEditor,
} from './SiteContentEditor';

export type AdminTab = 'books' | 'writers' | CmsSectionTab | 'access';

interface AdminStudioModalProps {
  open: boolean;
  isAdmin: boolean;
  initialTab?: AdminTab;
  initialEditBook?: Book | null;
  initialEditWriter?: Writer | null;
  books: Book[];
  writers: Writer[];
  siteInfo: SiteInfo;
  siteContent: SiteContent;
  hasLiveData: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

const emptyBookForm = {
  id: '',
  title: '',
  writerId: '',
  type: 'উপন্যাস',
  color: COVER_COLORS[0].hex as string,
  year: '',
  pages: '',
  isbn: '',
  readUrl: '',
  about: '',
  note: '',
  isPublic: true,
};

const emptyWriterForm = {
  id: '',
  name: '',
  englishName: '',
  role: '',
  photoUrl: '',
  birthDate: '',
  birthPlace: '',
  deathDate: '',
  era: '',
  bio: '',
  longBio: '',
  awards: '',
  notableWorks: '',
  isPublic: true,
};

function isCmsTab(tab: AdminTab): tab is CmsSectionTab {
  return tab.startsWith('cms-');
}

export function AdminStudioModal({
  open,
  isAdmin,
  initialTab = 'books',
  initialEditBook = null,
  initialEditWriter = null,
  books,
  writers,
  siteInfo,
  siteContent,
  hasLiveData,
  onClose,
  onRefresh,
}: AdminStudioModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'book' | 'writer' | 'access'; id: string; label: string } | null
  >(null);

  const [accessRoles, setAccessRoles] = useState<AccessRole[]>([]);
  const [accessForm, setAccessForm] = useState<{
    email: string;
    displayName: string;
    role: AccessRoleType;
  }>({ email: '', displayName: '', role: 'moderator' });

  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [writerForm, setWriterForm] = useState(emptyWriterForm);
  const [infoForm, setInfoForm] = useState({
    about: siteInfo.about,
    email: siteInfo.email,
    phone: siteInfo.phone,
    address: siteInfo.address,
    blogUrl: siteInfo.blogUrl,
    founder: siteInfo.founder ?? '',
    facebookName: siteInfo.facebookName ?? '',
    facebookUrl: siteInfo.facebookUrl ?? '',
  });
  const [cmsDraft, setCmsDraft] = useState<SiteContent>(siteContent);

  const liveWriters = writers.filter((w) => !w.isPreview);
  const liveBooks = books.filter((b) => !b.isPreview);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setPendingDelete(null);
    setInfoForm({
      about: siteInfo.about,
      email: siteInfo.email,
      phone: siteInfo.phone,
      address: siteInfo.address,
      blogUrl: siteInfo.blogUrl,
      founder: siteInfo.founder ?? '',
      facebookName: siteInfo.facebookName ?? '',
      facebookUrl: siteInfo.facebookUrl ?? '',
    });
    setCmsDraft({
      brand: { ...siteContent.brand },
      hero: { ...siteContent.hero },
      books: { ...siteContent.books },
      writers: { ...siteContent.writers },
      contact: { ...siteContent.contact },
      ui: { ...siteContent.ui },
      toggles: { ...siteContent.toggles },
    });

    if (initialEditBook && !initialEditBook.isPreview) {
      setTab('books');
      setBookForm({
        id: initialEditBook.id,
        title: initialEditBook.title,
        writerId: initialEditBook.writerId,
        type: initialEditBook.type,
        color: initialEditBook.color,
        year: initialEditBook.year ?? '',
        pages: initialEditBook.pages ?? '',
        isbn: initialEditBook.isbn ?? '',
        readUrl: initialEditBook.readUrl ?? '',
        about: initialEditBook.about,
        note: initialEditBook.note,
        isPublic: initialEditBook.isPublic,
      });
    } else if (initialEditWriter && !initialEditWriter.isPreview) {
      setTab('writers');
      setWriterForm({
        id: initialEditWriter.id,
        name: initialEditWriter.name,
        englishName: initialEditWriter.englishName ?? '',
        role: initialEditWriter.role ?? '',
        photoUrl: initialEditWriter.photoUrl ?? '',
        birthDate: initialEditWriter.birthDate ?? '',
        birthPlace: initialEditWriter.birthPlace ?? '',
        deathDate: initialEditWriter.deathDate ?? '',
        era: initialEditWriter.era ?? '',
        bio: initialEditWriter.bio,
        longBio: initialEditWriter.longBio ?? '',
        awards: initialEditWriter.awards ?? '',
        notableWorks: initialEditWriter.notableWorks ?? '',
        isPublic: initialEditWriter.isPublic,
      });
    } else {
      const allowed = isAdmin || initialTab === 'books' || initialTab === 'writers';
      setTab(allowed ? initialTab : 'books');
      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
      setWriterForm(emptyWriterForm);
    }

    if (isAdmin) {
      fetchAccessRoles()
        .then(setAccessRoles)
        .catch(() => setAccessRoles([]));
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialEditBook, initialEditWriter, initialTab, isAdmin]);

  if (!open) return null;

  const extractMessage = (err: unknown): string => {
    if (err instanceof Error) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (parsed.error?.toLowerCase().includes('permission')) {
          return 'এই কাজটি করার অনুমতি নেই। অনুগ্রহ করে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।';
        }
        if (parsed.error) return parsed.error;
      } catch {
        return err.message;
      }
    }
    return 'সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleSeed = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await seedStarterCatalog();
      await onRefresh();
      setNotice({ type: 'ok', text: 'নমুনা বই, লেখক ও প্রকাশনীর তথ্য ডেটাবেসে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveBook({
        id: bookForm.id || undefined,
        title: bookForm.title,
        writerId: bookForm.writerId,
        type: bookForm.type,
        color: bookForm.color,
        year: bookForm.year,
        pages: bookForm.pages,
        isbn: bookForm.isbn,
        readUrl: bookForm.readUrl,
        about: bookForm.about,
        note: bookForm.note,
        isPublic: bookForm.isPublic,
      });
      await onRefresh();
      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
      setNotice({ type: 'ok', text: 'বইয়ের তথ্য সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWriter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveWriter({
        id: writerForm.id || undefined,
        name: writerForm.name,
        englishName: writerForm.englishName,
        role: writerForm.role,
        photoUrl: writerForm.photoUrl,
        birthDate: writerForm.birthDate,
        birthPlace: writerForm.birthPlace,
        deathDate: writerForm.deathDate,
        era: writerForm.era,
        bio: writerForm.bio,
        longBio: writerForm.longBio,
        awards: writerForm.awards,
        notableWorks: writerForm.notableWorks,
        isPublic: writerForm.isPublic,
      });
      await onRefresh();
      setWriterForm(emptyWriterForm);
      setNotice({ type: 'ok', text: 'লেখকের তথ্য সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setNotice(null);
    try {
      if (pendingDelete.kind === 'book') {
        await removeBook(pendingDelete.id);
        await onRefresh();
        if (bookForm.id === pendingDelete.id) {
          setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
        }
        setNotice({ type: 'ok', text: 'বইটি মুছে ফেলা হয়েছে।' });
      } else if (pendingDelete.kind === 'writer') {
        await removeWriter(pendingDelete.id);
        await onRefresh();
        if (writerForm.id === pendingDelete.id) setWriterForm(emptyWriterForm);
        setNotice({ type: 'ok', text: 'লেখকের পরিচিতি মুছে ফেলা হয়েছে।' });
      } else if (pendingDelete.kind === 'access') {
        await removeAccessRole(pendingDelete.id);
        const updated = await fetchAccessRoles();
        setAccessRoles(updated);
        setNotice({ type: 'ok', text: 'অ্যাক্সেস অনুমতি বাতিল করা হয়েছে।' });
      }
      setPendingDelete(null);
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteWriter = (writer: Writer) => {
    const linked = liveBooks.some((b) => b.writerId === writer.id);
    if (linked) {
      setNotice({
        type: 'err',
        text: 'এই লেখকের নামে প্রকাশিত বই রয়েছে। আগে বইগুলো মুছুন বা অন্য লেখকের নামে স্থানান্তর করুন।',
      });
      return;
    }
    setPendingDelete({ kind: 'writer', id: writer.id, label: writer.name });
  };

  const handleSaveCmsContent = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveSiteContent(cmsDraft);
      await onRefresh();
      setNotice({
        type: 'ok',
        text: 'ওয়েবসাইটের লেখা ও সেটিংস সফলভাবে সংরক্ষিত হয়েছে।',
      });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveContactAndInfo = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await Promise.all([saveSiteInfo(infoForm), saveSiteContent(cmsDraft)]);
      await onRefresh();
      setNotice({
        type: 'ok',
        text: 'আমাদের কথা, যোগাযোগের তথ্য ও শিরোনাম সফলভাবে হালনাগাদ হয়েছে।',
      });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleResetCmsSection = (section: CmsSectionTab) => {
    setCmsDraft((prev) => resetCmsSectionDraft(prev, section));
    setNotice({
      type: 'ok',
      text: 'এই অংশটি ডিফল্ট লেখায় ফিরিয়ে আনা হয়েছে। স্থায়ী করতে “পরিবর্তন সংরক্ষণ করুন” চাপুন।',
    });
  };

  const handleSaveAccess = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveAccessRole({
        email: accessForm.email,
        displayName: accessForm.displayName,
        role: accessForm.role,
      });
      const updated = await fetchAccessRoles();
      setAccessRoles(updated);
      setAccessForm({ email: '', displayName: '', role: 'moderator' });
      setNotice({ type: 'ok', text: 'অ্যাক্সেস অনুমতি সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAccessRole = async (entry: AccessRole) => {
    const nextRole: AccessRoleType = entry.role === 'admin' ? 'moderator' : 'admin';
    setBusy(true);
    setNotice(null);
    try {
      await saveAccessRole({
        email: entry.email,
        displayName: entry.displayName,
        role: nextRole,
        isUpdate: true,
      });
      const updated = await fetchAccessRoles();
      setAccessRoles(updated);
      setNotice({
        type: 'ok',
        text: `${entry.email}-এর দায়িত্ব এখন ${nextRole === 'admin' ? 'অ্যাডমিন' : 'মডারেটর'}।`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  const navGroups: Array<{
    heading: string;
    items: Array<{ key: AdminTab; label: string; icon: typeof BookOpen; count?: number }>;
  }> = [
    {
      heading: 'তালিকা ও কন্টেন্ট',
      items: [
        { key: 'books', label: 'বই', icon: BookOpen, count: liveBooks.length },
        { key: 'writers', label: 'লেখক', icon: Feather, count: liveWriters.length },
      ],
    },
    ...(isAdmin
      ? [
          {
            heading: 'ওয়েবসাইট এডিটর',
            items: [
              { key: 'cms-brand' as AdminTab, label: 'ব্র্যান্ড ও হেডার', icon: Globe },
              { key: 'cms-hero' as AdminTab, label: 'হিরো সেকশন', icon: Sparkles },
              { key: 'cms-books' as AdminTab, label: 'বইয়ের লেখা', icon: LayoutTemplate },
              { key: 'cms-writers' as AdminTab, label: 'লেখক ও প্রোফাইল', icon: Feather },
              { key: 'cms-contact' as AdminTab, label: 'আমাদের কথা ও যোগাযোগ', icon: Mail },
              { key: 'cms-ui' as AdminTab, label: 'লগইন, ফুটার ও টগল', icon: SlidersHorizontal },
            ],
          },
          {
            heading: 'সিস্টেম',
            items: [
              {
                key: 'access' as AdminTab,
                label: 'অনুমতি ও টিম',
                icon: ShieldCheck,
                count: accessRoles.length + 1,
              },
            ],
          },
        ]
      : []),
  ];

  const allFlatNav = navGroups.flatMap((g) => g.items);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
    >
      {/* Top Studio Bar */}
      <header className="bg-[var(--deep)] text-[#f1f5f2] border-b border-[var(--gold)]/40 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-full bg-white p-1 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
            <img
              src={siteContent.brand.logoUrl || DEFAULT_LOGO_URL}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <h2
              id="admin-studio-title"
              className="font-display text-lg sm:text-xl text-[var(--gold)] leading-tight truncate"
            >
              {siteContent.brand.brandName} — ব্যবস্থাপনা
            </h2>
            <p className="text-[11px] text-[#c5d6ce] leading-tight truncate">
              {isAdmin
                ? siteContent.ui.adminRoleLabel + ' · সম্পূর্ণ ওয়েবসাইট নিয়ন্ত্রণ'
                : siteContent.ui.moderatorRoleLabel + ' · বই ও লেখক সম্পাদনা'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm border border-[var(--gold)] text-[#f1f5f2] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          সাইটে ফিরে যান
        </button>
      </header>

      {/* Mobile Horizontal Nav Strip */}
      <nav
        aria-label="ব্যবস্থাপনা মেনু"
        className="lg:hidden bg-[var(--surface)] border-b border-[var(--line)] px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0"
      >
        {allFlatNav.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setNotice(null);
                setPendingDelete(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[2px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {typeof item.count === 'number' && <span className="opacity-75">({item.count})</span>}
            </button>
          );
        })}
      </nav>

      {/* Studio Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 bg-[var(--surface)] border-r border-[var(--line)] overflow-y-auto shrink-0 py-5 px-3 space-y-6">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <p className="px-3 mb-2 text-[11px] font-medium text-[var(--muted)]">
                {group.heading}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.key;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => {
                          setTab(item.key);
                          setNotice(null);
                          setPendingDelete(null);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-[2px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--deep)] text-[#f1f5f2]'
                            : 'text-[var(--ink)] hover:bg-[var(--bg)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {typeof item.count === 'number' && (
                          <span
                            className={`text-xs tabular-nums ${
                              active ? 'text-[#c5d6ce]' : 'text-[var(--muted)]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        {/* Scrollable Workspace */}
        <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-5xl mx-auto space-y-6">
            {!hasLiveData && isAdmin && (
              <div className="p-4 border border-[var(--gold)]/60 bg-[var(--gold)]/10 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[var(--ink)]">
                  ডেটাবেসে এখনো কোনো বই বা লেখক নেই। বর্তমানে খসড়ার নমুনা তালিকা দেখানো হচ্ছে।
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeed}
                  className="px-4 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  নমুনা তালিকা সংরক্ষণ করুন
                </button>
              </div>
            )}

            {notice && (
              <div
                role="status"
                className={`px-4 py-3 text-sm border ${
                  notice.type === 'ok'
                    ? 'border-[#b9d4c7] dark:border-[#2e5a47] bg-[#eef6f2] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                    : 'border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] text-[#8a2323] dark:text-[#f2a3a3]'
                }`}
              >
                {notice.text}
              </div>
            )}

            {pendingDelete && (
              <div
                role="alert"
                className="p-4 border border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-sm text-[#8a2323] dark:text-[#f2a3a3]">
                  “{pendingDelete.label}” স্থায়ীভাবে মুছে ফেলবেন?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmDelete}
                    className="px-3.5 py-1.5 text-xs bg-[#8a2323] text-white rounded-[2px] cursor-pointer disabled:opacity-60"
                  >
                    হ্যাঁ, মুছুন
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPendingDelete(null)}
                    className="px-3.5 py-1.5 text-xs border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] rounded-[2px] cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            )}

            {tab === 'books' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
                <form
                  onSubmit={handleSaveBook}
                  className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">
                      {bookForm.id ? 'বই সম্পাদনা' : 'নতুন বই যোগ করুন'}
                    </h3>
                    {bookForm.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' })
                        }
                        className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        নতুন ফর্ম
                      </button>
                    )}
                  </div>

                  {liveWriters.length === 0 ? (
                    <p className="text-sm text-[var(--muted)] p-4 border border-[var(--line)] bg-[var(--bg)]">
                      নতুন বই যোগ করার আগে “লেখক” ট্যাব থেকে অন্তত একজন লেখক যুক্ত করুন অথবা ওপরের বোতাম দিয়ে নমুনা তালিকা সংরক্ষণ করুন।
                    </p>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="book-title" className={labelClass}>বইয়ের নাম *</label>
                        <input
                          id="book-title"
                          required
                          maxLength={LIMITS.bookTitle}
                          value={bookForm.title}
                          onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="book-writer" className={labelClass}>লেখক *</label>
                          <select
                            id="book-writer"
                            required
                            value={bookForm.writerId}
                            onChange={(e) => setBookForm({ ...bookForm, writerId: e.target.value })}
                            className={inputClass}
                          >
                            <option value="">নির্বাচন করুন</option>
                            {liveWriters.map((w) => (
                              <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="book-type" className={labelClass}>ধরন / বিভাগ *</label>
                          <input
                            id="book-type"
                            list="bornobeej-categories"
                            required
                            maxLength={LIMITS.bookType}
                            value={bookForm.type}
                            onChange={(e) => setBookForm({ ...bookForm, type: e.target.value })}
                            className={inputClass}
                          />
                          <datalist id="bornobeej-categories">
                            {DEFAULT_CATEGORIES.map((c) => (
                              <option key={c} value={c} />
                            ))}
                          </datalist>
                        </div>
                      </div>

                      <div>
                        <span className={labelClass}>প্রচ্ছদের রঙ</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {COVER_COLORS.map((swatch) => (
                            <button
                              key={swatch.hex}
                              type="button"
                              title={swatch.label}
                              aria-label={swatch.label}
                              aria-pressed={bookForm.color === swatch.hex}
                              onClick={() => setBookForm({ ...bookForm, color: swatch.hex })}
                              className={`w-7 h-7 rounded-[2px] border cursor-pointer transition-transform ${
                                bookForm.color === swatch.hex
                                  ? 'border-[var(--gold)] ring-2 ring-[var(--gold)] scale-110'
                                  : 'border-black/20'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label htmlFor="book-year" className={labelClass}>প্রকাশকাল</label>
                          <input
                            id="book-year"
                            maxLength={LIMITS.bookYear}
                            placeholder="১৯৭২"
                            value={bookForm.year}
                            onChange={(e) => setBookForm({ ...bookForm, year: e.target.value })}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label htmlFor="book-pages" className={labelClass}>পৃষ্ঠা</label>
                          <input
                            id="book-pages"
                            maxLength={LIMITS.bookPages}
                            placeholder="১৬০"
                            value={bookForm.pages}
                            onChange={(e) => setBookForm({ ...bookForm, pages: e.target.value })}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label htmlFor="book-isbn" className={labelClass}>ISBN</label>
                          <input
                            id="book-isbn"
                            maxLength={LIMITS.bookIsbn}
                            value={bookForm.isbn}
                            onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="book-about" className={labelClass}>বই সম্পর্কে *</label>
                        <textarea
                          id="book-about"
                          required
                          rows={3}
                          maxLength={LIMITS.bookAbout}
                          value={bookForm.about}
                          onChange={(e) => setBookForm({ ...bookForm, about: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="book-note" className={labelClass}>সম্পাদকের নোট *</label>
                        <textarea
                          id="book-note"
                          required
                          rows={3}
                          maxLength={LIMITS.bookNote}
                          value={bookForm.note}
                          onChange={(e) => setBookForm({ ...bookForm, note: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="book-url" className={labelClass}>
                          ব্লগ বা পাঠাংশের লিঙ্ক (ঐচ্ছিক)
                        </label>
                        <input
                          id="book-url"
                          type="url"
                          maxLength={LIMITS.readUrl}
                          placeholder="https://..."
                          value={bookForm.readUrl}
                          onChange={(e) => setBookForm({ ...bookForm, readUrl: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bookForm.isPublic}
                          onChange={(e) => setBookForm({ ...bookForm, isPublic: e.target.checked })}
                          className="accent-[var(--deep)]"
                        />
                        <span>পাঠকদের জন্য প্রকাশ করুন</span>
                      </label>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                        >
                          {bookForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'বই যুক্ত করুন'}
                        </button>
                      </div>
                    </>
                  )}
                </form>

                <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                  <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
                    সংরক্ষিত বইসমূহ ({liveBooks.length})
                  </h3>
                  {liveBooks.length === 0 ? (
                    <p className="text-sm text-[var(--muted)] py-4">
                      ডেটাবেসে এখনো কোনো বই যুক্ত হয়নি।
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {liveBooks.map((b) => {
                        const wName = liveWriters.find((w) => w.id === b.writerId)?.name ?? 'অজ্ঞাত লেখক';
                        return (
                          <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-5 h-7 shrink-0 border border-[#d9a93a]/80"
                                style={{ backgroundColor: b.color }}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{b.title}</p>
                                <p className="text-xs text-[var(--muted)] truncate">
                                  {wName} · {b.type}
                                  {!b.isPublic ? ' · খসড়া' : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label="সম্পাদনা"
                                onClick={() =>
                                  setBookForm({
                                    id: b.id,
                                    title: b.title,
                                    writerId: b.writerId,
                                    type: b.type,
                                    color: b.color,
                                    year: b.year ?? '',
                                    pages: b.pages ?? '',
                                    isbn: b.isbn ?? '',
                                    readUrl: b.readUrl ?? '',
                                    about: b.about,
                                    note: b.note,
                                    isPublic: b.isPublic,
                                  })
                                }
                                className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  aria-label="মুছুন"
                                  onClick={() =>
                                    setPendingDelete({ kind: 'book', id: b.id, label: b.title })
                                  }
                                  className="p-2 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {tab === 'writers' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
                <form
                  onSubmit={handleSaveWriter}
                  className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">
                      {writerForm.id ? 'লেখক সম্পাদনা' : 'নতুন লেখক যোগ করুন'}
                    </h3>
                    {writerForm.id && (
                      <button
                        type="button"
                        onClick={() => setWriterForm(emptyWriterForm)}
                        className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        নতুন ফর্ম
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-name" className={labelClass}>লেখকের নাম (বাংলা) *</label>
                      <input
                        id="writer-name"
                        required
                        maxLength={LIMITS.writerName}
                        value={writerForm.name}
                        onChange={(e) => setWriterForm({ ...writerForm, name: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-en-name" className={labelClass}>নাম (ইংরেজি)</label>
                      <input
                        id="writer-en-name"
                        maxLength={LIMITS.writerEnglishName}
                        placeholder="Asim Saha"
                        value={writerForm.englishName}
                        onChange={(e) =>
                          setWriterForm({ ...writerForm, englishName: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-role" className={labelClass}>সাহিত্যিক পরিচয়</label>
                      <input
                        id="writer-role"
                        maxLength={LIMITS.writerRole}
                        placeholder="কবি, কথাসাহিত্যিক"
                        value={writerForm.role}
                        onChange={(e) => setWriterForm({ ...writerForm, role: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-era" className={labelClass}>সময়কাল</label>
                      <input
                        id="writer-era"
                        maxLength={LIMITS.writerEra}
                        placeholder="১৯৪৯–২০২৪"
                        value={writerForm.era}
                        onChange={(e) => setWriterForm({ ...writerForm, era: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-birth-date" className={labelClass}>জন্ম তারিখ</label>
                      <input
                        id="writer-birth-date"
                        maxLength={LIMITS.writerBirthDate}
                        placeholder="২০ ফেব্রুয়ারি ১৯৪৯"
                        value={writerForm.birthDate}
                        onChange={(e) =>
                          setWriterForm({ ...writerForm, birthDate: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-death-date" className={labelClass}>মৃত্যু (প্রযোজ্য হলে)</label>
                      <input
                        id="writer-death-date"
                        maxLength={LIMITS.writerDeathDate}
                        placeholder="১৮ জুন ২০২৪"
                        value={writerForm.deathDate}
                        onChange={(e) =>
                          setWriterForm({ ...writerForm, deathDate: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-birth-place" className={labelClass}>জন্মস্থান</label>
                      <input
                        id="writer-birth-place"
                        maxLength={LIMITS.writerBirthPlace}
                        placeholder="নেত্রকোনা, বাংলাদেশ"
                        value={writerForm.birthPlace}
                        onChange={(e) =>
                          setWriterForm({ ...writerForm, birthPlace: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-photo" className={labelClass}>ছবির লিঙ্ক (URL)</label>
                      <input
                        id="writer-photo"
                        type="url"
                        maxLength={LIMITS.writerPhotoUrl}
                        placeholder="https://..."
                        value={writerForm.photoUrl}
                        onChange={(e) => setWriterForm({ ...writerForm, photoUrl: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="writer-bio" className={labelClass}>
                      সংক্ষিপ্ত পরিচিতি (তালিকায় দেখাবে) *
                    </label>
                    <textarea
                      id="writer-bio"
                      required
                      rows={2}
                      maxLength={LIMITS.writerBio}
                      value={writerForm.bio}
                      onChange={(e) => setWriterForm({ ...writerForm, bio: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="writer-long-bio" className={labelClass}>
                      বিস্তারিত জীবন ও সাহিত্যকর্ম (প্রোফাইল পাতায় দেখাবে)
                    </label>
                    <textarea
                      id="writer-long-bio"
                      rows={4}
                      maxLength={LIMITS.writerLongBio}
                      placeholder="একাধিক অনুচ্ছেদ লিখতে ফাঁকা লাইন দিন..."
                      value={writerForm.longBio}
                      onChange={(e) => setWriterForm({ ...writerForm, longBio: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-awards" className={labelClass}>
                        সম্মাননা ও পুরস্কার (কমা বা নতুন লাইনে)
                      </label>
                      <textarea
                        id="writer-awards"
                        rows={2}
                        maxLength={LIMITS.writerAwards}
                        value={writerForm.awards}
                        onChange={(e) => setWriterForm({ ...writerForm, awards: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-notable" className={labelClass}>
                        উল্লেখযোগ্য রচনা (কমা বা নতুন লাইনে)
                      </label>
                      <textarea
                        id="writer-notable"
                        rows={2}
                        maxLength={LIMITS.writerNotableWorks}
                        value={writerForm.notableWorks}
                        onChange={(e) =>
                          setWriterForm({ ...writerForm, notableWorks: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={writerForm.isPublic}
                      onChange={(e) =>
                        setWriterForm({ ...writerForm, isPublic: e.target.checked })
                      }
                      className="accent-[var(--deep)]"
                    />
                    <span>পাঠকদের জন্য প্রকাশ করুন</span>
                  </label>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                    >
                      {writerForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'লেখক যুক্ত করুন'}
                    </button>
                  </div>
                </form>

                <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                  <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
                    সংরক্ষিত লেখকবৃন্দ ({liveWriters.length})
                  </h3>
                  {liveWriters.length === 0 ? (
                    <p className="text-sm text-[var(--muted)] py-4">
                      ডেটাবেসে এখনো কোনো লেখক যুক্ত হয়নি।
                    </p>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {liveWriters.map((w) => {
                        const count = liveBooks.filter((b) => b.writerId === w.id).length;
                        return (
                          <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{w.name}</p>
                              <p className="text-xs text-[var(--muted)] truncate">
                                {w.era ? `${w.era} · ` : ''}
                                {count}টি বই
                                {!w.isPublic ? ' · খসড়া' : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label="সম্পাদনা"
                                onClick={() =>
                                  setWriterForm({
                                    id: w.id,
                                    name: w.name,
                                    englishName: w.englishName ?? '',
                                    role: w.role ?? '',
                                    photoUrl: w.photoUrl ?? '',
                                    birthDate: w.birthDate ?? '',
                                    birthPlace: w.birthPlace ?? '',
                                    deathDate: w.deathDate ?? '',
                                    era: w.era ?? '',
                                    bio: w.bio,
                                    longBio: w.longBio ?? '',
                                    awards: w.awards ?? '',
                                    notableWorks: w.notableWorks ?? '',
                                    isPublic: w.isPublic,
                                  })
                                }
                                className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  aria-label="মুছুন"
                                  onClick={() => requestDeleteWriter(w)}
                                  className="p-2 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {isAdmin && isCmsTab(tab) && (
              <SiteContentEditor
                section={tab}
                draft={cmsDraft}
                infoDraft={infoForm}
                busy={busy}
                onChangeDraft={setCmsDraft}
                onChangeInfo={setInfoForm}
                onSaveContent={handleSaveCmsContent}
                onSaveContactAndInfo={handleSaveContactAndInfo}
                onResetSection={handleResetCmsSection}
              />
            )}

            {tab === 'access' && isAdmin && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
                <form
                  onSubmit={handleSaveAccess}
                  className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                >
                  <div className="pb-3 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">নতুন অ্যাডমিন বা মডারেটর</h3>
                    <p className="text-xs text-[var(--muted)] leading-relaxed mt-1">
                      শুধুমাত্র এখানে যুক্ত করা Google ইমেইলগুলোই লগইন করতে পারবে। মডারেটররা বই ও লেখক যোগ/সম্পাদনা করতে পারবেন; অ্যাডমিনরা পুরো ওয়েবসাইট ও টিম পরিচালনা করতে পারবেন।
                    </p>
                  </div>

                  <div>
                    <label htmlFor="access-email" className={labelClass}>Google ইমেইল ঠিকানা *</label>
                    <input
                      id="access-email"
                      type="email"
                      required
                      maxLength={LIMITS.accessEmail}
                      placeholder="name@gmail.com"
                      value={accessForm.email}
                      onChange={(e) => setAccessForm({ ...accessForm, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="access-name" className={labelClass}>নাম / পরিচয় (ঐচ্ছিক)</label>
                    <input
                      id="access-name"
                      maxLength={LIMITS.accessDisplayName}
                      placeholder="যেমন: সহ-সম্পাদক"
                      value={accessForm.displayName}
                      onChange={(e) =>
                        setAccessForm({ ...accessForm, displayName: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="access-role" className={labelClass}>দায়িত্ব / অনুমতি *</label>
                    <select
                      id="access-role"
                      value={accessForm.role}
                      onChange={(e) =>
                        setAccessForm({ ...accessForm, role: e.target.value as AccessRoleType })
                      }
                      className={inputClass}
                    >
                      <option value="moderator">মডারেটর (বই ও লেখক সম্পাদনা)</option>
                      <option value="admin">অ্যাডমিন (সম্পূর্ণ নিয়ন্ত্রণ)</option>
                    </select>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                    >
                      অনুমতি যুক্ত করুন
                    </button>
                  </div>
                </form>

                <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                  <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
                    অনুমোদিত অ্যাকাউন্টসমূহ ({accessRoles.length + 1})
                  </h3>
                  <ul className="divide-y divide-[var(--line)]">
                    <li className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{ADMIN_EMAIL}</p>
                        <p className="text-xs text-[var(--gold-ink)]">
                          প্রধান অ্যাডমিন · স্থায়ী
                        </p>
                      </div>
                    </li>

                    {accessRoles.map((entry) => (
                      <li key={entry.email} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">
                            {entry.displayName ? `${entry.displayName} (${entry.email})` : entry.email}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            {entry.role === 'admin' ? 'অ্যাডমিন' : 'মডারেটর'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleAccessRole(entry)}
                            className="px-2.5 py-1 text-xs border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer whitespace-nowrap disabled:opacity-60"
                          >
                            {entry.role === 'admin' ? 'মডারেটর করুন' : 'অ্যাডমিন করুন'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            aria-label="অনুমতি বাতিল করুন"
                            onClick={() =>
                              setPendingDelete({
                                kind: 'access',
                                id: entry.email,
                                label: entry.email,
                              })
                            }
                            className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer disabled:opacity-60"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
