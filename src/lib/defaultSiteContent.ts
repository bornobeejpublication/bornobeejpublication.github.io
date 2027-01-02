import { ASSET_OR_IMAGE_PATTERN, HEX_COLOR_PATTERN, type SiteContent } from '../types';

export const DEFAULT_LOGO_URL = '/assets/aistudio/logo_remob_bag_lications_752ba82e.png';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brand: {
    brandName: 'বর্ণবীজ প্রকাশনী',
    tagline: 'জ্ঞান ও সাহিত্যে প্রসারে',
    logoUrl: DEFAULT_LOGO_URL,
    pageTitle: 'বর্ণবীজ প্রকাশনী — জ্ঞান ও সাহিত্যে প্রসারে',
    copyrightText: '© বর্ণবীজ প্রকাশনী। সর্বস্বত্ব সংরক্ষিত।',
    navBooks: 'বই',
    navWriters: 'লেখক',
    navAbout: 'আমাদের কথা',
    navContact: 'যোগাযোগ',
    loginButton: 'লগইন',
    adminButton: 'ব্যবস্থাপনা',
    moderatorButton: 'সম্পাদনা',
    devCreditText: 'Md. Shihab Ahammed Nafi',
    devCreditUrl: 'https://aboutnafii.blogspot.com',
  },
  hero: {
    headlineLine1: 'বর্ণ থেকে বীজ,',
    headlineLine2: 'বীজ থেকে বই',
    subtitle: 'জ্ঞান ও সাহিত্যে প্রসারে — আমাদের প্রকাশিত বই আর সেই বইয়ের পেছনের মানুষদের সঙ্গে পরিচিত হোন।',
    ctaLabel: 'বই দেখুন',
    stack1Label: 'কবিতা',
    stack1Color: '#243f6b',
    stack2Label: 'উপন্যাস',
    stack2Color: '#6e2940',
    stack3Label: 'শিশুতোষ',
    stack3Color: '#7a5310',
  },
  books: {
    heading: 'আমাদের বই',
    manageButton: 'বই ও তালিকা পরিচালনা',
    searchPlaceholder: 'বই বা লেখক খুঁজুন',
    allCategoryLabel: 'সব',
    emptyMessage: 'কোনো বই পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।',
    resetFilterLabel: 'সব বই দেখুন',
    editorNoteHeading: 'সম্পাদকের নোট',
    readMoreLabel: 'বিস্তারিত পড়ুন',
    saveBookmarkLabel: 'সংরক্ষণ করুন',
    savedBookmarkLabel: 'সংরক্ষিত আছে',
    closeLabel: 'বন্ধ করুন',
    pagesSuffix: 'পৃষ্ঠা',
    isbnLabel: 'ISBN',
    editBookLabel: 'সম্পাদনা করুন',
  },
  writers: {
    heading: 'আমাদের লেখক',
    manageButton: 'লেখক প্রোফাইল পরিচালনা',
    viewProfileLabel: 'প্রোফাইল দেখুন',
    booksPrefix: 'বই:',
    noBooksLabel: 'বই যুক্ত হয়নি',
    backLabel: 'লেখক তালিকায় ফিরুন',
    copyLinkLabel: 'লিঙ্ক কপি',
    copiedLinkLabel: 'লিঙ্ক কপি হয়েছে',
    editProfileLabel: 'প্রোফাইল সম্পাদনা',
    summaryHeading: 'সংক্ষিপ্ত পরিচিতি',
    birthDateLabel: 'জন্ম তারিখ',
    birthPlaceLabel: 'জন্মস্থান',
    deathDateLabel: 'মৃত্যু',
    eraLabel: 'সময়কাল',
    roleLabel: 'পরিচয়',
    publishedCountLabel: 'প্রকাশিত বই',
    bioHeading: 'জীবন ও সাহিত্যকর্ম',
    expandBioLabel: 'বিস্তারিত পড়ুন',
    collapseBioLabel: 'সংক্ষিপ্ত করুন',
    awardsHeading: 'সম্মাননা ও পুরস্কার',
    notableWorksHeading: 'উল্লেখযোগ্য রচনা',
    writerBooksHeading: 'বর্ণবীজ প্রকাশিত বই',
    emptyWriterBooksMessage: 'এই লেখকের কোনো বই এখনো প্রকাশনীর তালিকায় যুক্ত হয়নি।',
    searchHeading: 'লেখক খুঁজুন',
    searchPlaceholder: 'লেখকের নাম লিখুন',
    emptySearchMessage: 'কোনো লেখক পাওয়া যায়নি।',
    sideNoteText: 'বর্ণবীজ প্রকাশনীর সম্পূর্ণ বইয়ের তালিকা ঘুরে দেখতে মূল পাতায় ফিরে যান।',
    sideNoteLinkLabel: 'সব বই ও লেখক দেখুন',
  },
  contact: {
    aboutHeading: 'আমাদের কথা',
    contactHeading: 'যোগাযোগ করুন',
    emailLabel: 'ইমেইল',
    phoneLabel: 'ফোন',
    addressLabel: 'স্থায়ী ঠিকানা',
    blogButtonLabel: 'আমাদের ব্লগ পড়ুন',
  },
  ui: {
    loginModalTitle: 'অ্যাডমিন ও মডারেটর লগইন',
    loginModalSubtitle:
      'এই লগইন শুধুমাত্র অনুমোদিত অ্যাডমিন ও মডারেটরদের জন্য। আপনার অনুমোদিত Google অ্যাকাউন্ট ব্যবহার করে প্রবেশ করুন।',
    googleLoginButton: 'Google দিয়ে লগইন করুন',
    verifyingLoginLabel: 'যাচাই করা হচ্ছে…',
    unauthorizedMessage:
      'দুঃখিত, এই ইমেইল অ্যাকাউন্টটির অ্যাডমিন বা মডারেটর প্রবেশাধিকার নেই। অনুগ্রহ করে অনুমোদিত ইমেইল দিয়ে লগইন করুন।',
    adminPanelButton: 'প্রকাশনী ব্যবস্থাপনা খুলুন',
    moderatorPanelButton: 'সম্পাদনা প্যানেল খুলুন',
    savedBooksHeading: 'সংরক্ষিত বই',
    emptyBookmarksMessage: 'এখনো কোনো বই সংরক্ষণ করা হয়নি। যেকোনো বইয়ের বিবরণ খুলে সংরক্ষণ করুন।',
    lightModeLabel: 'আলো মোড',
    darkModeLabel: 'অন্ধকার মোড',
    logoutLabel: 'লগআউট',
    footerEditLabel: 'তথ্য সম্পাদনা',
    primaryAdminLabel: 'প্রধান অ্যাডমিন',
    adminRoleLabel: 'অ্যাডমিন',
    moderatorRoleLabel: 'মডারেটর',
  },
  toggles: {
    showHeroStack: true,
    showBooksSection: true,
    showWritersSection: true,
    showAboutSection: true,
    showContactSection: true,
    showBlogButton: true,
    showLogoInHeader: true,
    showLogoInAbout: true,
    showLogoInFooter: true,
    showAwardsAndNotable: true,
  },
};

function mergeStrings<T extends object>(base: T, incoming?: Partial<T>): T {
  const result = { ...base };
  if (!incoming || typeof incoming !== 'object') return result;
  for (const key of Object.keys(base) as Array<keyof T>) {
    const val = incoming[key];
    if (typeof val === 'string') {
      result[key] = val as T[keyof T];
    }
  }
  return result;
}

function mergeBooleans<T extends object>(base: T, incoming?: Partial<T>): T {
  const result = { ...base };
  if (!incoming || typeof incoming !== 'object') return result;
  for (const key of Object.keys(base) as Array<keyof T>) {
    const val = incoming[key];
    if (typeof val === 'boolean') {
      result[key] = val as T[keyof T];
    }
  }
  return result;
}

/** Merges partial Firestore /siteInfo/content data safely onto DEFAULT_SITE_CONTENT. */
export function mergeSiteContent(partial?: Partial<SiteContent> | null): SiteContent {
  if (!partial) {
    return {
      brand: { ...DEFAULT_SITE_CONTENT.brand },
      hero: { ...DEFAULT_SITE_CONTENT.hero },
      books: { ...DEFAULT_SITE_CONTENT.books },
      writers: { ...DEFAULT_SITE_CONTENT.writers },
      contact: { ...DEFAULT_SITE_CONTENT.contact },
      ui: { ...DEFAULT_SITE_CONTENT.ui },
      toggles: { ...DEFAULT_SITE_CONTENT.toggles },
    };
  }

  const brand = mergeStrings(DEFAULT_SITE_CONTENT.brand, partial.brand);
  if (!ASSET_OR_IMAGE_PATTERN.test(brand.logoUrl)) {
    brand.logoUrl = DEFAULT_LOGO_URL;
  }

  const hero = mergeStrings(DEFAULT_SITE_CONTENT.hero, partial.hero);
  if (!HEX_COLOR_PATTERN.test(hero.stack1Color)) hero.stack1Color = DEFAULT_SITE_CONTENT.hero.stack1Color;
  if (!HEX_COLOR_PATTERN.test(hero.stack2Color)) hero.stack2Color = DEFAULT_SITE_CONTENT.hero.stack2Color;
  if (!HEX_COLOR_PATTERN.test(hero.stack3Color)) hero.stack3Color = DEFAULT_SITE_CONTENT.hero.stack3Color;

  return {
    brand,
    hero,
    books: mergeStrings(DEFAULT_SITE_CONTENT.books, partial.books),
    writers: mergeStrings(DEFAULT_SITE_CONTENT.writers, partial.writers),
    contact: mergeStrings(DEFAULT_SITE_CONTENT.contact, partial.contact),
    ui: mergeStrings(DEFAULT_SITE_CONTENT.ui, partial.ui),
    toggles: mergeBooleans(DEFAULT_SITE_CONTENT.toggles, partial.toggles),
    updatedBy: partial.updatedBy,
    updatedAt: partial.updatedAt,
  };
}
