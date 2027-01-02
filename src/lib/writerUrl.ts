export const PUBLIC_SITE_URL = 'https://bornobeejpublication.github.io';

function isPreviewOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '[::1]' ||
    host.endsWith('.run.app') ||
    host.endsWith('.webcontainer.io') ||
    host.endsWith('.local')
  );
}

const BN_TO_LATIN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

const BN_VOWELS: Record<string, string> = {
  অ: 'o',
  আ: 'a',
  ই: 'i',
  ঈ: 'i',
  উ: 'u',
  ঊ: 'u',
  ঋ: 'ri',
  এ: 'e',
  ঐ: 'oi',
  ও: 'o',
  ঔ: 'ou',
};

const BN_KAR: Record<string, string> = {
  'া': 'a',
  'ি': 'i',
  'ী': 'i',
  'ু': 'u',
  'ূ': 'u',
  'ৃ': 'ri',
  'ে': 'e',
  'ৈ': 'oi',
  'ো': 'o',
  'ৌ': 'ou',
};

const BN_CONSONANTS: Record<string, string> = {
  ক: 'k',
  খ: 'kh',
  গ: 'g',
  ঘ: 'gh',
  ঙ: 'ng',
  চ: 'ch',
  ছ: 'chh',
  জ: 'j',
  ঝ: 'jh',
  ঞ: 'n',
  ট: 't',
  ঠ: 'th',
  ড: 'd',
  ঢ: 'dh',
  ণ: 'n',
  ত: 't',
  থ: 'th',
  দ: 'd',
  ধ: 'dh',
  ন: 'n',
  প: 'p',
  ফ: 'f',
  ব: 'b',
  ভ: 'bh',
  ম: 'm',
  য: 'j',
  র: 'r',
  ল: 'l',
  শ: 'sh',
  ষ: 'sh',
  স: 's',
  হ: 'h',
  ড়: 'r',
  ঢ়: 'rh',
  য়: 'y',
  ৎ: 't',
  'ং': 'ng',
  'ঃ': 'h',
  'ঁ': '',
};

const BN_SPECIAL_CLUSTERS: Array<[string, string]> = [
  ['ক্ষ', 'ksh'],
  ['জ্ঞ', 'gg'],
  ['ঞ্জ', 'nj'],
  ['ঞ্চ', 'nch'],
  ['ঙ্গ', 'ng'],
  ['ঙ্ক', 'nk'],
];

function transliterateBengali(text: string): string {
  let src = text;
  for (const [cluster, repl] of BN_SPECIAL_CLUSTERS) {
    src = src.split(cluster).join(repl);
  }
  const chars = Array.from(src);
  let out = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (BN_TO_LATIN_DIGITS[ch]) {
      out += BN_TO_LATIN_DIGITS[ch];
      continue;
    }
    if (BN_VOWELS[ch]) {
      out += BN_VOWELS[ch];
      continue;
    }
    if (BN_KAR[ch]) {
      out += BN_KAR[ch];
      continue;
    }
    if (ch === '্') {
      // Hasanta suppresses inherent vowel
      continue;
    }
    if (BN_CONSONANTS[ch] !== undefined) {
      out += BN_CONSONANTS[ch];
      const next = chars[i + 1];
      const next2 = chars[i + 2];
      // Add subtle inherent vowel only between consonants that aren't joined by hasanta or explicit vowel kar
      if (
        ch !== 'ং' &&
        ch !== 'ঃ' &&
        ch !== 'ঁ' &&
        ch !== 'ৎ' &&
        next &&
        next !== '্' &&
        !BN_KAR[next] &&
        !BN_VOWELS[next] &&
        (BN_CONSONANTS[next] !== undefined || next2 !== undefined) &&
        BN_CONSONANTS[next] !== undefined
      ) {
        out += 'a';
      }
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Generates a clean URL slug from an English or Bengali name/title
 * (e.g. "Kazi Nazrul Islam" -> "kazi-nazrul-islam", "গীতাঞ্জলি" -> "gitanjali").
 * Returns empty string if no ASCII letters/digits remain so callers can fall back to a safe ID.
 */
export function slugifyAscii(raw: string): string {
  const transliterated = /[\u0980-\u09FF]/.test(raw) ? transliterateBengali(raw) : raw;
  return transliterated
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function getBaseOrigin(): string {
  if (typeof window === 'undefined') return PUBLIC_SITE_URL;
  return isPreviewOrLocalHost(window.location.hostname)
    ? PUBLIC_SITE_URL
    : window.location.origin;
}

/** Returns the clean client-side path for a writer profile page. */
export function getWriterPath(writerId: string): string {
  return `/writer/${encodeURIComponent(writerId)}`;
}

/** Returns the clean client-side path for a shareable book detail page. */
export function getBookPath(bookId: string): string {
  return `/book/${encodeURIComponent(bookId)}`;
}

/** Reads a writer id from either clean `/writer/<id>` or legacy `#writer/<id>` URLs. */
export function getWriterIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/writer\/([^/]+)\/?$/);
  if (pathMatch) {
    try {
      return decodeURIComponent(pathMatch[1]);
    } catch {
      return pathMatch[1];
    }
  }
  const hashMatch = window.location.hash.match(/^#writer\/(.+)$/);
  if (hashMatch) {
    try {
      return decodeURIComponent(hashMatch[1]);
    } catch {
      return hashMatch[1];
    }
  }
  return null;
}

/** Reads a book id from either clean `/book/<id>` or legacy `#book/<id>` URLs. */
export function getBookIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/book\/([^/]+)\/?$/);
  if (pathMatch) {
    try {
      return decodeURIComponent(pathMatch[1]);
    } catch {
      return pathMatch[1];
    }
  }
  const hashMatch = window.location.hash.match(/^#book\/(.+)$/);
  if (hashMatch) {
    try {
      return decodeURIComponent(hashMatch[1]);
    } catch {
      return hashMatch[1];
    }
  }
  return null;
}

/** Returns true when the current browser URL points to a writer profile route. */
export function isWriterRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/writer/') ||
    window.location.hash.startsWith('#writer/')
  );
}

/** Returns true when the current browser URL points to a book detail route. */
export function isBookRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname.startsWith('/book/') ||
    window.location.hash.startsWith('#book/')
  );
}

/** Builds the shareable, hash-free writer profile URL. */
export function getWriterShareUrl(writerId: string): string {
  return `${getBaseOrigin()}${getWriterPath(writerId)}`;
}

/** Builds the shareable, hash-free book detail URL. */
export function getBookShareUrl(bookId: string): string {
  return `${getBaseOrigin()}${getBookPath(bookId)}`;
}

export type AppSectionPage = 'home' | 'categories' | 'library';
export type LibraryTabKey = 'wishlist' | 'orders' | 'saved' | 'recent';

/** Reads the active storefront section page from pathname or legacy hash so refreshes stay on the same page. */
export function getMobilePageFromLocation(): AppSectionPage {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/categories' || window.location.hash.startsWith('#categories')) return 'categories';
  if (path === '/library' || window.location.hash.startsWith('#library')) return 'library';
  return 'home';
}

/** Builds the clean URL path for a top-level storefront section page. */
export function getMobilePagePath(
  page: AppSectionPage,
  params?: { cat?: string; tab?: LibraryTabKey },
): string {
  if (page === 'categories') {
    const qs = params?.cat ? `?cat=${encodeURIComponent(params.cat)}` : '';
    return `/categories${qs}`;
  }
  if (page === 'library') {
    const qs = params?.tab && params.tab !== 'wishlist' ? `?tab=${encodeURIComponent(params.tab)}` : '';
    return `/library${qs}`;
  }
  return '/';
}

/** Reads the selected category query param on /categories refresh. */
export function getCategoryFromLocation(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sp = new URLSearchParams(window.location.search);
    return sp.get('cat') || '';
  } catch {
    return '';
  }
}

/** Reads the selected tab query param on /library refresh. */
export function getLibraryTabFromLocation(): LibraryTabKey {
  if (typeof window === 'undefined') return 'wishlist';
  try {
    const sp = new URLSearchParams(window.location.search);
    const val = sp.get('tab');
    if (val === 'orders' || val === 'saved' || val === 'recent' || val === 'wishlist') {
      return val;
    }
  } catch {
    // Ignore malformed query
  }
  return 'wishlist';
}

