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

/**
 * Generates a clean URL slug from an English name/title (e.g. "Kazi Nazrul Islam" -> "kazi-nazrul-islam").
 * Returns empty string if no ASCII letters/digits remain so callers can fall back to a safe ID.
 */
export function slugifyAscii(raw: string): string {
  return raw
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
