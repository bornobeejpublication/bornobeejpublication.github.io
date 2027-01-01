import { useEffect } from 'react';
import { Bookmark, LogOut, Moon, Settings2, Sun, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccessRoleType, Bookmark as BookmarkRecord, SiteContent } from '../types';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  role: AccessRoleType | null;
  content: SiteContent;
  isPrimaryAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  bookmarks: BookmarkRecord[];
  darkMode: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onLogOut: () => void;
  onOpenAdmin: () => void;
  onToggleTheme: () => void;
  onSelectBookmark: (bookId: string) => void;
  onRemoveBookmark: (bookId: string) => void;
}

export function AccountModal({
  open,
  user,
  role,
  content,
  isPrimaryAdmin,
  signingIn,
  authError,
  bookmarks,
  darkMode,
  onClose,
  onSignIn,
  onLogOut,
  onOpenAdmin,
  onToggleTheme,
  onSelectBookmark,
  onRemoveBookmark,
}: AccountModalProps) {
  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const ui = content.ui;
  const initial = (user?.displayName || user?.email || 'অ')[0].toUpperCase();
  const roleLabel = isPrimaryAdmin
    ? ui.primaryAdminLabel
    : role === 'admin'
      ? ui.adminRoleLabel
      : ui.moderatorRoleLabel;
  const displayError =
    authError && authError.includes('প্রবেশাধিকার নেই')
      ? ui.unauthorizedMessage
      : authError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={content.books.closeLabel}
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!user ? (
          <div>
            <div className="w-24 h-24 mx-auto mb-4 p-2 bg-white border border-[var(--line)] rounded-[2px] flex items-center justify-center">
              <img
                src={content.brand.logoUrl}
                alt={content.brand.brandName}
                className="w-full h-full object-contain"
              />
            </div>
            <h2 id="account-modal-title" className="font-display text-2xl mb-2 text-center">
              {ui.loginModalTitle}
            </h2>
            <p className="text-[var(--muted)] text-sm leading-relaxed mb-6 text-center">
              {ui.loginModalSubtitle}
            </p>

            {displayError && (
              <p
                role="alert"
                className="text-sm text-[#8a2323] dark:text-[#f2a3a3] bg-[#fdf2f2] dark:bg-[#3a1a1a] border border-[#ebcaca] dark:border-[#632b2b] px-4 py-3 mb-5 leading-relaxed"
              >
                {displayError}
              </p>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="w-full py-2.5 px-5 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] rounded-[2px] border border-[var(--gold)] transition-colors cursor-pointer disabled:opacity-60 font-medium"
            >
              {signingIn ? ui.verifyingLoginLabel : ui.googleLoginButton}
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-4 pb-5 border-b border-[var(--line)] pr-8">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'ব্যবহারকারী'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-[var(--line)] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[var(--deep)] text-[var(--gold)] grid place-items-center font-display text-xl shrink-0">
                  {initial}
                </div>
              )}
              <div className="min-w-0">
                <h2 id="account-modal-title" className="font-display text-xl truncate">
                  {user.displayName || roleLabel}
                </h2>
                <p className="text-xs text-[var(--muted)] truncate">{user.email}</p>
                <p className="text-xs text-[var(--gold-ink)] mt-0.5">{roleLabel}</p>
              </div>
            </div>

            <div className="py-4 border-b border-[var(--line)]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--gold)] text-[#14231e] font-medium rounded-[2px] hover:brightness-95 transition cursor-pointer"
              >
                <Settings2 className="w-4 h-4" />
                {role === 'admin' ? ui.adminPanelButton : ui.moderatorPanelButton}
              </button>
            </div>

            <div className="py-5 border-b border-[var(--line)]">
              <div className="flex items-center gap-2 mb-3">
                <Bookmark className="w-4 h-4 text-[var(--gold-ink)]" />
                <h3 className="font-display text-lg">{ui.savedBooksHeading}</h3>
              </div>

              {bookmarks.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">{ui.emptyBookmarksMessage}</p>
              ) : (
                <ul className="divide-y divide-[var(--line)]">
                  {bookmarks.map((bm) => (
                    <li key={bm.id} className="flex items-center justify-between gap-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectBookmark(bm.bookId);
                        }}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 hover:text-[var(--gold-ink)] transition-colors cursor-pointer"
                      >
                        <span
                          className="w-4 h-6 shrink-0 border border-[#d9a93a]/80"
                          style={{ backgroundColor: bm.color }}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium truncate">{bm.bookTitle}</span>
                          <span className="block text-xs text-[var(--muted)] truncate">
                            {bm.writerName}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.bookId)}
                        aria-label="তালিকা থেকে সরান"
                        className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-[var(--line)] rounded-[2px] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {darkMode ? ui.lightModeLabel : ui.darkModeLabel}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await onLogOut();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-[var(--line)] text-[var(--ink)] rounded-[2px] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                {ui.logoutLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
