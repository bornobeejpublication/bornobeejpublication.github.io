export const ADMIN_EMAIL = 'bornobijwebsite@gmail.com';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
export const URL_PATTERN = /^(https:\/\/.*|http:\/\/.*|)$/;
export const ASSET_OR_URL_PATTERN = /^(https:\/\/.*|http:\/\/.*|\/assets\/.*|)$/;
export const MAX_IMAGE_DATA_URL_LENGTH = 140000;
export const URL_OR_IMAGE_PATTERN =
  /^(https:\/\/.*|http:\/\/.*|data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+|)$/;
export const ASSET_OR_IMAGE_PATTERN =
  /^(https:\/\/.*|http:\/\/.*|\/assets\/.*|data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+|)$/;

/** Volumetric limits synced verbatim with firebase-blueprint.json & firestore.rules */
export const LIMITS = {
  writerName: 120,
  writerEnglishName: 120,
  writerRole: 120,
  writerPhotoUrl: MAX_IMAGE_DATA_URL_LENGTH,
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
  bookEditorName: 120,
  bookYear: 30,
  bookPages: 20,
  bookIsbn: 40,
  bookPrice: 30,
  bookOriginalPrice: 30,
  bookCoverUrl: MAX_IMAGE_DATA_URL_LENGTH,
  bookSampleExcerpt: 4000,
  bookBinding: 60,
  bookEdition: 60,
  bookPaperQuality: 80,
  orderCode: 32,
  orderAddress: 400,
  orderBkashTrx: 40,
  orderCourierName: 60,
  orderCourierCode: 60,
  questionName: 100,
  questionText: 500,
  questionAnswer: 1200,
  couponCode: 24,
  couponDesc: 160,
  newsTitle: 160,
  newsDateText: 80,
  newsLocation: 160,
  newsSummary: 1200,
  bannerTitle: 140,
  bannerSubtitle: 260,
  bannerCtaLabel: 60,
  announcementText: 220,
  comboTitle: 160,
  comboDesc: 1000,
  reviewName: 100,
  reviewComment: 1200,
  requestName: 100,
  requestPhone: 40,
  requestNote: 500,
  manuscriptAuthor: 120,
  manuscriptTitle: 160,
  manuscriptSynopsis: 2000,
  readUrl: 300,
  siteAbout: 3000,
  siteEmail: 120,
  sitePhone: 60,
  siteAddress: 300,
  blogUrl: 300,
  siteFounder: 120,
  siteFacebookName: 100,
  siteFacebookUrl: 300,
  accessEmail: 120,
  accessDisplayName: 100,
  cmsBrandName: 100,
  cmsTagline: 160,
  cmsLogoUrl: MAX_IMAGE_DATA_URL_LENGTH,
  cmsPageTitle: 120,
  cmsCopyright: 200,
  cmsNavLabel: 40,
  cmsHeroLine: 100,
  cmsHeroSubtitle: 400,
  cmsCta: 60,
  cmsStackLabel: 40,
  cmsHeading: 100,
  cmsManageButton: 80,
  cmsPlaceholder: 100,
  cmsShortLabel: 40,
  cmsMedLabel: 60,
  cmsLongLabel: 80,
  cmsEmptyShort: 160,
  cmsEmptyMed: 200,
  cmsEmptyLong: 240,
  cmsSideNote: 300,
  cmsModalSubtitle: 300,
  cmsUnauthorized: 320,
  cmsDevCredit: 100,
  cmsDevUrl: 300,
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
  editorName?: string;
  year?: string;
  pages?: string;
  isbn?: string;
  readUrl?: string;
  price?: string;
  originalPrice?: string;
  inStock?: boolean;
  coverUrl?: string;
  sampleExcerpt?: string;
  samplePages?: string[];
  samplePdfUrl?: string;
  binding?: string;
  edition?: string;
  paperQuality?: string;
  isNewRelease?: boolean;
  isBestseller?: boolean;
  isPreOrder?: boolean;
  isPublisherPick?: boolean;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface Combo {
  id: string;
  title: string;
  description?: string;
  bookIds: string[];
  price: string;
  originalPrice?: string;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface Review {
  id: string;
  bookId: string;
  bookTitle: string;
  reviewerName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt?: unknown;
}

export type BookRequestType = 'restock' | 'preorder';
export type BookRequestStatus = 'new' | 'contacted' | 'done';

export interface BookRequest {
  id: string;
  bookId: string;
  bookTitle: string;
  requestType: BookRequestType;
  readerName: string;
  phone: string;
  note?: string;
  status: BookRequestStatus;
  createdAt?: unknown;
}

export type DeliveryZone = 'dhaka' | 'outside' | 'pickup';
export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card';
export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'done' | 'cancelled';

export interface OrderItem {
  kind: 'book' | 'combo';
  id: string;
  title: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderCode: string;
  userId?: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  address: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  paymentMethod: PaymentMethod;
  bkashTrxId?: string;
  couponCode?: string;
  discountAmount?: number;
  note?: string;
  courierName?: string;
  courierTrackingCode?: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  createdAt?: unknown;
}

export type CouponDiscountType = 'percent' | 'fixed';

export interface Coupon {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotal: number;
  description?: string;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  id: string;
  orderCode: string;
  status: OrderStatus;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  total: number;
  itemCount: number;
  courierName?: string;
  courierTrackingCode?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookQuestion {
  id: string;
  bookId: string;
  bookTitle: string;
  askerName: string;
  question: string;
  answer?: string;
  answeredAt?: unknown;
  published: boolean;
  createdAt?: unknown;
}

export type NewsCategory = 'bookfair' | 'launch' | 'news' | 'event';

export interface NewsEvent {
  id: string;
  title: string;
  category: NewsCategory;
  dateText: string;
  location?: string;
  summary: string;
  imageUrl?: string;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaLink?: string;
  imageUrl: string;
  sortOrder: number;
  isPublic: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StorefrontConfig {
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink?: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export type ManuscriptStatus = 'new' | 'reviewing' | 'accepted' | 'archived';

export interface Manuscript {
  id: string;
  authorName: string;
  phone: string;
  email?: string;
  bookTitle: string;
  category: string;
  synopsis: string;
  sampleUrl?: string;
  status: ManuscriptStatus;
  createdAt?: unknown;
}

export interface SiteInfo {
  about: string;
  email: string;
  phone: string;
  address: string;
  blogUrl: string;
  founder?: string;
  facebookName?: string;
  facebookUrl?: string;
  updatedBy?: string;
  updatedAt?: unknown;
  isPreview?: boolean;
}

export interface SiteContentBrand {
  brandName: string;
  tagline: string;
  logoUrl: string;
  pageTitle: string;
  copyrightText: string;
  navBooks: string;
  navWriters: string;
  navAbout: string;
  navContact: string;
  loginButton: string;
  adminButton: string;
  moderatorButton: string;
  devCreditText: string;
  devCreditUrl: string;
}

export interface SiteContentHero {
  headlineLine1: string;
  headlineLine2: string;
  subtitle: string;
  ctaLabel: string;
  stack1Label: string;
  stack1Color: string;
  stack2Label: string;
  stack2Color: string;
  stack3Label: string;
  stack3Color: string;
}

export interface SiteContentBooks {
  heading: string;
  manageButton: string;
  searchPlaceholder: string;
  allCategoryLabel: string;
  emptyMessage: string;
  resetFilterLabel: string;
  editorNoteHeading: string;
  readMoreLabel: string;
  saveBookmarkLabel: string;
  savedBookmarkLabel: string;
  closeLabel: string;
  pagesSuffix: string;
  isbnLabel: string;
  editBookLabel: string;
}

export interface SiteContentWriters {
  heading: string;
  manageButton: string;
  viewProfileLabel: string;
  booksPrefix: string;
  noBooksLabel: string;
  backLabel: string;
  copyLinkLabel: string;
  copiedLinkLabel: string;
  editProfileLabel: string;
  summaryHeading: string;
  birthDateLabel: string;
  birthPlaceLabel: string;
  deathDateLabel: string;
  eraLabel: string;
  roleLabel: string;
  publishedCountLabel: string;
  bioHeading: string;
  expandBioLabel: string;
  collapseBioLabel: string;
  awardsHeading: string;
  notableWorksHeading: string;
  writerBooksHeading: string;
  emptyWriterBooksMessage: string;
  searchHeading: string;
  searchPlaceholder: string;
  emptySearchMessage: string;
  sideNoteText: string;
  sideNoteLinkLabel: string;
}

export interface SiteContentContact {
  aboutHeading: string;
  contactHeading: string;
  emailLabel: string;
  phoneLabel: string;
  addressLabel: string;
  blogButtonLabel: string;
}

export interface SiteContentUI {
  loginModalTitle: string;
  loginModalSubtitle: string;
  googleLoginButton: string;
  verifyingLoginLabel: string;
  unauthorizedMessage: string;
  adminPanelButton: string;
  moderatorPanelButton: string;
  savedBooksHeading: string;
  emptyBookmarksMessage: string;
  lightModeLabel: string;
  darkModeLabel: string;
  logoutLabel: string;
  footerEditLabel: string;
  primaryAdminLabel: string;
  adminRoleLabel: string;
  moderatorRoleLabel: string;
}

export interface SiteContentToggles {
  showHeroStack: boolean;
  showBooksSection: boolean;
  showWritersSection: boolean;
  showAboutSection: boolean;
  showContactSection: boolean;
  showBlogButton: boolean;
  showLogoInHeader: boolean;
  showLogoInAbout: boolean;
  showLogoInFooter: boolean;
  showAwardsAndNotable: boolean;
}

export interface SiteContent {
  brand: SiteContentBrand;
  hero: SiteContentHero;
  books: SiteContentBooks;
  writers: SiteContentWriters;
  contact: SiteContentContact;
  ui: SiteContentUI;
  toggles: SiteContentToggles;
  updatedBy?: string;
  updatedAt?: unknown;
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

export type AccessRoleType = 'admin' | 'moderator';

export interface AccessRole {
  email: string;
  role: AccessRoleType;
  displayName?: string;
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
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
