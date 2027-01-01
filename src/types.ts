export const ADMIN_EMAIL = 'bornobijwebsite@gmail.com';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
export const URL_PATTERN = /^(https:\/\/.*|http:\/\/.*|)$/;

/** Volumetric limits synced verbatim with firebase-blueprint.json & firestore.rules */
export const LIMITS = {
  writerName: 120,
  writerEnglishName: 120,
  writerRole: 120,
  writerPhotoUrl: 300,
  writerBirthDate: 80,
  writerBirthPlace: 140,
  writerDeathDate: 80,
  writerBio: 1200,
  writerLongBio: 5000,
  writerAwards: 500,
  writerNotableWorks: 600,
  writerEra: 60,
  bookTitle: 160,
  bookType: 50,
  bookAbout: 2000,
  bookNote: 1500,
  bookYear: 30,
  bookPages: 20,
  bookIsbn: 40,
  readUrl: 300,
  siteAbout: 3000,
  siteEmail: 120,
  sitePhone: 60,
  siteAddress: 300,
  blogUrl: 300,
} as const;

export const COVER_COLORS = [
  { label: 'নীল', hex: '#243f6b' },
  { label: 'বনসবুজ', hex: '#1f5a47' },
  { label: 'খয়েরি লাল', hex: '#6e2940' },
  { label: 'সোনালি বাদামি', hex: '#7a5310' },
  { label: 'গভীর স্লেট', hex: '#2c3e4c' },
  { label: 'তামাটে', hex: '#6b3a26' },
  { label: 'বেগুনি', hex: '#432e58' },
  { label: 'গাঢ় অলিভ', hex: '#3d4d29' },
] as const;

export const DEFAULT_CATEGORIES = ['কবিতা', 'উপন্যাস', 'গল্প', 'প্রবন্ধ', 'শিশুতোষ'];

export interface Writer {
  id: string;
  name: string;
  englishName?: string;
  role?: string;
  photoUrl?: string;
  birthDate?: string;
  birthPlace?: string;
  deathDate?: string;
  bio: string;
  longBio?: string;
  awards?: string;
  notableWorks?: string;
  era?: string;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface Book {
  id: string;
  title: string;
  writerId: string;
  type: string;
  color: string;
  about: string;
  note: string;
  year?: string;
  pages?: string;
  isbn?: string;
  readUrl?: string;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface SiteInfo {
  about: string;
  email: string;
  phone: string;
  address: string;
  blogUrl: string;
  updatedBy?: string;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface Bookmark {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  writerName: string;
  color: string;
  createdAt?: unknown;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
