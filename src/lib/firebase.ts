import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ArticleSectionCategory,
  NewsArticle,
  NewsCategory,
} from '../types/news';

export const ADMIN_EMAIL = 'a01063521475@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors in restricted private browsing modes
});

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function getFirebaseQuotaHelpUrl(): string {
  return `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
}

export function isQuotaExceededMessage(message: string): boolean {
  return (
    message.includes('Quota exceeded') ||
    message.includes('Free daily read units per project')
  );
}

const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidDocId(id: string): boolean {
  return DOC_ID_REGEX.test(id);
}

function clampString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      const str = parsed.toString();
      return str.length <= 1024 ? str : '';
    }
    return '';
  } catch {
    return '';
  }
}

const VALID_ARTICLE_CATEGORIES: ArticleSectionCategory[] = [
  '정치',
  '경제',
  'IT/과학',
  '사회',
];

const VALID_SUBSCRIPTION_CATEGORIES: NewsCategory[] = [
  '전체',
  '정치',
  '경제',
  'IT/과학',
  '사회',
];

export interface FirestoreSubscription {
  uid: string;
  email: string;
  displayName: string;
  category: NewsCategory;
  active: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.uid || !isValidDocId(user.uid)) {
    throw new Error('유효하지 않은 사용자 식별자입니다.');
  }

  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  const safeDisplayName = clampString(user.displayName || user.email || '', 100);

  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(profileRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }
    return;
  }

  const currentData = existingSnap.data();
  if (currentData?.displayName !== safeDisplayName) {
    try {
      await updateDoc(profileRef, {
        displayName: safeDisplayName,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }
}

export async function upsertSubscription(
  user: User,
  category: NewsCategory,
  active: boolean
): Promise<void> {
  if (!user.uid || !isValidDocId(user.uid) || !user.email) {
    throw new Error('구독 저장을 위해 확인된 이메일 계정이 필요합니다.');
  }

  const safeCategory: NewsCategory = VALID_SUBSCRIPTION_CATEGORIES.includes(category)
    ? category
    : '전체';
  const safeDisplayName = clampString(user.displayName || '', 100);
  const safeEmail = clampString(user.email, 254);

  const subPath = `subscriptions/${user.uid}`;
  const subRef = doc(db, 'subscriptions', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(subRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, subPath);
  }

  if (existingSnap.exists()) {
    try {
      await updateDoc(subRef, {
        category: safeCategory,
        active,
        displayName: safeDisplayName,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, subPath);
    }
  } else {
    try {
      await setDoc(subRef, {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        category: safeCategory,
        active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, subPath);
    }
  }
}

export async function adminSetSubscriptionActive(
  targetUid: string,
  active: boolean
): Promise<void> {
  if (!isValidDocId(targetUid)) {
    throw new Error('유효하지 않은 구독자 ID입니다.');
  }
  const subPath = `subscriptions/${targetUid}`;
  try {
    await updateDoc(doc(db, 'subscriptions', targetUid), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, subPath);
  }
}

export async function adminDeleteSubscription(targetUid: string): Promise<void> {
  if (!isValidDocId(targetUid)) {
    throw new Error('유효하지 않은 구독자 ID입니다.');
  }
  const subPath = `subscriptions/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'subscriptions', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, subPath);
  }
}

export async function saveBookmarkToFirestore(
  user: User,
  article: NewsArticle
): Promise<void> {
  if (!isValidDocId(user.uid) || !isValidDocId(article.id)) {
    throw new Error('유효하지 않은 기사 또는 사용자 식별자입니다.');
  }

  await ensureUserProfile(user);

  const safeCategory: ArticleSectionCategory = VALID_ARTICLE_CATEGORIES.includes(
    article.category
  )
    ? article.category
    : '사회';

  const safePress = clampString(article.press || '뉴스', 80) || '뉴스';
  const safeLinkGuide = `${safePress} · ${safeCategory} 원문 링크`;

  const bookmarkPath = `users/${user.uid}/bookmarks/${article.id}`;
  const bookmarkRef = doc(db, 'users', user.uid, 'bookmarks', article.id);

  try {
    await setDoc(bookmarkRef, {
      uid: user.uid,
      articleId: article.id,
      category: safeCategory,
      press: safePress,
      pressInitial: clampString(article.pressInitial || '뉴', 8) || '뉴',
      title: clampString(article.title, 300) || '제목 없음',
      summary: safeLinkGuide,
      content: [safeLinkGuide],
      publishedAt: clampString(article.publishedAt, 64),
      publishedMinutesAgo: clampNumber(article.publishedMinutesAgo, 0, 10000000, 0),
      readMinutes: clampNumber(article.readMinutes, 1, 120, 2),
      chartRank: clampNumber(article.chartRank, 1, 500, 1),
      reporter: clampString(article.reporter, 80),
      url: sanitizeHttpUrl(article.url),
      imageUrl: '',
      imageAlt: clampString(`${safePress} - ${article.title}`, 300),
      savedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bookmarkPath);
  }
}

export async function removeBookmarkFromFirestore(
  user: User,
  articleId: string
): Promise<void> {
  if (!isValidDocId(user.uid) || !isValidDocId(articleId)) {
    throw new Error('유효하지 않은 스크랩 삭제 요청입니다.');
  }

  const bookmarkPath = `users/${user.uid}/bookmarks/${articleId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'bookmarks', articleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, bookmarkPath);
  }
}

export interface WatchlistKeyword {
  keywordId: string;
  keyword: string;
  createdAt?: Timestamp;
}

export function buildWatchlistKeywordId(keyword: string): string {
  const normalized = keyword.trim().toLowerCase().slice(0, 30);
  const bytes = new TextEncoder().encode(normalized);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 120);
  return `kw_${hex}`;
}

export async function addWatchlistKeywordToFirestore(
  user: User,
  rawKeyword: string
): Promise<void> {
  const keyword = clampString(rawKeyword, 30);
  if (!keyword) {
    throw new Error('키워드를 입력해 주세요.');
  }
  if (!isValidDocId(user.uid)) {
    throw new Error('유효하지 않은 사용자 식별자입니다.');
  }

  const keywordId = buildWatchlistKeywordId(keyword);
  if (!isValidDocId(keywordId)) {
    throw new Error('유효하지 않은 키워드 식별자입니다.');
  }

  await ensureUserProfile(user);

  const watchPath = `users/${user.uid}/watchlist/${keywordId}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'watchlist', keywordId), {
      uid: user.uid,
      keywordId,
      keyword,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, watchPath);
  }
}

export async function removeWatchlistKeywordFromFirestore(
  user: User,
  keywordId: string
): Promise<void> {
  if (!isValidDocId(user.uid) || !isValidDocId(keywordId)) {
    throw new Error('유효하지 않은 키워드 삭제 요청입니다.');
  }

  const watchPath = `users/${user.uid}/watchlist/${keywordId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'watchlist', keywordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, watchPath);
  }
}

export type FirestoreSiteAdMediaType = 'image' | 'video' | 'youtube';

export interface FirestoreSiteAd {
  id: string;
  mediaType: FirestoreSiteAdMediaType;
  title: string;
  advertiser: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  youtubeId: string;
  linkUrl: string;
  ctaText: string;
  tags: string[];
  active: boolean;
  updatedAt: string;
}

export interface SiteAdSaveInput {
  mediaType: FirestoreSiteAdMediaType;
  title: string;
  advertiser: string;
  description: string;
  imageUrl: string;
  videoUrl: string;
  youtubeId: string;
  linkUrl: string;
  ctaText: string;
  tags: string[];
  active: boolean;
}

const SITE_AD_DOC_ID = 'main';
const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export async function fetchSiteAdFromFirestore(): Promise<FirestoreSiteAd | null> {
  const adPath = `site_ads/${SITE_AD_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'site_ads', SITE_AD_DOC_ID));
    if (!snap.exists()) return null;
    const raw = snap.data();
    const mediaType: FirestoreSiteAdMediaType =
      raw.mediaType === 'video' || raw.mediaType === 'youtube'
        ? raw.mediaType
        : 'image';
    const updatedIso =
      raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
        ? (raw.updatedAt as Timestamp).toDate().toISOString()
        : new Date().toISOString();
    return {
      id: typeof raw.id === 'string' ? raw.id : SITE_AD_DOC_ID,
      mediaType,
      title: typeof raw.title === 'string' ? raw.title : '',
      advertiser: typeof raw.advertiser === 'string' ? raw.advertiser : '',
      description: typeof raw.description === 'string' ? raw.description : '',
      imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
      videoUrl: typeof raw.videoUrl === 'string' ? raw.videoUrl : '',
      youtubeId: typeof raw.youtubeId === 'string' ? raw.youtubeId : '',
      linkUrl: typeof raw.linkUrl === 'string' ? raw.linkUrl : '',
      ctaText: typeof raw.ctaText === 'string' ? raw.ctaText : '',
      tags: Array.isArray(raw.tags)
        ? raw.tags.filter((t): t is string => typeof t === 'string').slice(0, 6)
        : [],
      active: raw.active !== false,
      updatedAt: updatedIso,
    };
  } catch (error) {
    console.warn(`Unable to load ${adPath} from Firestore:`, error);
    return null;
  }
}

export async function saveSiteAdToFirestore(
  input: SiteAdSaveInput
): Promise<FirestoreSiteAd> {
  const adPath = `site_ads/${SITE_AD_DOC_ID}`;
  const mediaType: FirestoreSiteAdMediaType =
    input.mediaType === 'video' || input.mediaType === 'youtube'
      ? input.mediaType
      : 'image';
  const safeYoutubeId = YOUTUBE_ID_REGEX.test(input.youtubeId.trim())
    ? input.youtubeId.trim()
    : '';
  const safeTags = (Array.isArray(input.tags) ? input.tags : [])
    .map((item) => clampString(item.replace(/^#+/, ''), 30))
    .filter(Boolean)
    .slice(0, 6);

  const payload = {
    id: SITE_AD_DOC_ID,
    mediaType,
    title: clampString(input.title, 160),
    advertiser: clampString(input.advertiser, 80),
    description: clampString(input.description, 400),
    imageUrl: sanitizeHttpUrl(input.imageUrl),
    videoUrl: sanitizeHttpUrl(input.videoUrl),
    youtubeId: safeYoutubeId,
    linkUrl: sanitizeHttpUrl(input.linkUrl),
    ctaText: clampString(input.ctaText, 40),
    tags: safeTags,
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'site_ads', SITE_AD_DOC_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, adPath);
  }

  return {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteSiteAdFromFirestore(): Promise<void> {
  const adPath = `site_ads/${SITE_AD_DOC_ID}`;
  try {
    await deleteDoc(doc(db, 'site_ads', SITE_AD_DOC_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, adPath);
  }
}

export type UploadSlotCategory = '기획/공지' | '정치' | '경제' | 'IT/과학' | '사회';
export type UploadSlotMediaType = 'none' | 'image' | 'youtube';

export const UPLOAD_SLOT_CATEGORIES: UploadSlotCategory[] = [
  '기획/공지',
  '정치',
  '경제',
  'IT/과학',
  '사회',
];

export interface FirestoreUploadSlot {
  id: string;
  slotNumber: number;
  category: UploadSlotCategory;
  title: string;
  body: string;
  author: string;
  mediaType: UploadSlotMediaType;
  imageUrl: string;
  youtubeId: string;
  linkUrl: string;
  rightsConfirmed: boolean;
  published: boolean;
  updatedAt: string;
}

export interface UploadSlotSaveInput {
  slotNumber: number;
  category: UploadSlotCategory;
  title: string;
  body: string;
  author: string;
  mediaType: UploadSlotMediaType;
  imageUrl: string;
  youtubeId: string;
  linkUrl: string;
  rightsConfirmed: boolean;
  published: boolean;
}

export function getUploadSlotId(slotNumber: number): string {
  const n = Math.min(20, Math.max(1, Math.trunc(slotNumber)));
  return `slot_${String(n).padStart(2, '0')}`;
}

function parseUploadSlotDoc(
  docId: string,
  raw: Record<string, unknown>
): FirestoreUploadSlot | null {
  const numMatch = docId.match(/^slot_(0[1-9]|1[0-9]|20)$/);
  const slotNumber =
    typeof raw.slotNumber === 'number' &&
    Number.isInteger(raw.slotNumber) &&
    raw.slotNumber >= 1 &&
    raw.slotNumber <= 20
      ? raw.slotNumber
      : numMatch
        ? Number.parseInt(numMatch[1], 10)
        : 0;
  if (slotNumber < 1 || slotNumber > 20) return null;

  const category: UploadSlotCategory = UPLOAD_SLOT_CATEGORIES.includes(
    raw.category as UploadSlotCategory
  )
    ? (raw.category as UploadSlotCategory)
    : '기획/공지';

  const mediaType: UploadSlotMediaType =
    raw.mediaType === 'image' || raw.mediaType === 'youtube'
      ? raw.mediaType
      : 'none';

  const rawUpdated = raw.updatedAt as { toDate?: () => Date } | undefined;
  const updatedIso =
    rawUpdated && typeof rawUpdated.toDate === 'function'
      ? rawUpdated.toDate().toISOString()
      : new Date().toISOString();

  return {
    id: docId,
    slotNumber,
    category,
    title: typeof raw.title === 'string' ? raw.title : '',
    body: typeof raw.body === 'string' ? raw.body : '',
    author: typeof raw.author === 'string' ? raw.author : 'H뉴스차트 편집부',
    mediaType,
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
    youtubeId: typeof raw.youtubeId === 'string' ? raw.youtubeId : '',
    linkUrl: typeof raw.linkUrl === 'string' ? raw.linkUrl : '',
    rightsConfirmed: raw.rightsConfirmed === true,
    published: raw.published === true,
    updatedAt: updatedIso,
  };
}

export async function fetchPublishedUploadSlots(): Promise<FirestoreUploadSlot[]> {
  try {
    const q = query(
      collection(db, 'upload_slots'),
      where('published', '==', true),
      limit(20)
    );
    const snap = await getDocs(q);
    const items: FirestoreUploadSlot[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseUploadSlotDoc(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      if (parsed && parsed.published && parsed.title.trim()) {
        items.push(parsed);
      }
    });
    return items.sort((a, b) => a.slotNumber - b.slotNumber);
  } catch (error) {
    console.warn('Unable to load published upload_slots from Firestore:', error);
    return [];
  }
}

export async function fetchAllUploadSlotsForAdmin(): Promise<FirestoreUploadSlot[]> {
  const colPath = 'upload_slots';
  try {
    const q = query(collection(db, 'upload_slots'), limit(20));
    const snap = await getDocs(q);
    const items: FirestoreUploadSlot[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseUploadSlotDoc(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) {
        items.push(parsed);
      }
    });
    return items.sort((a, b) => a.slotNumber - b.slotNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUploadSlotToFirestore(
  input: UploadSlotSaveInput
): Promise<FirestoreUploadSlot> {
  const slotNumber = Math.trunc(input.slotNumber);
  if (!Number.isInteger(slotNumber) || slotNumber < 1 || slotNumber > 20) {
    throw new Error('슬롯 번호는 1번부터 20번까지만 선택할 수 있습니다.');
  }
  const title = clampString(input.title, 160);
  if (!title) {
    throw new Error('제목을 입력해 주세요.');
  }
  if (!input.rightsConfirmed) {
    throw new Error(
      '지적재산권 보호 확인에 동의해야 업로드할 수 있습니다.'
    );
  }

  const slotId = getUploadSlotId(slotNumber);
  const slotPath = `upload_slots/${slotId}`;
  const category: UploadSlotCategory = UPLOAD_SLOT_CATEGORIES.includes(
    input.category
  )
    ? input.category
    : '기획/공지';
  const mediaType: UploadSlotMediaType =
    input.mediaType === 'image' || input.mediaType === 'youtube'
      ? input.mediaType
      : 'none';
  const safeYoutubeId =
    mediaType === 'youtube' && YOUTUBE_ID_REGEX.test(input.youtubeId.trim())
      ? input.youtubeId.trim()
      : '';
  const safeImageUrl =
    mediaType === 'image'
      ? sanitizeHttpUrl(input.imageUrl)
      : safeYoutubeId
        ? `https://i.ytimg.com/vi/${safeYoutubeId}/hqdefault.jpg`
        : '';

  const payload = {
    id: slotId,
    slotNumber,
    category,
    title,
    body: clampString(input.body, 2000),
    author: clampString(input.author || 'H뉴스차트 편집부', 60) || 'H뉴스차트 편집부',
    mediaType,
    imageUrl: safeImageUrl,
    youtubeId: safeYoutubeId,
    linkUrl: sanitizeHttpUrl(input.linkUrl),
    rightsConfirmed: true,
    published: Boolean(input.published),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'upload_slots', slotId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, slotPath);
  }

  return {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteUploadSlotFromFirestore(
  slotNumber: number
): Promise<void> {
  const n = Math.trunc(slotNumber);
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    throw new Error('유효하지 않은 슬롯 번호입니다.');
  }
  const slotId = getUploadSlotId(n);
  const slotPath = `upload_slots/${slotId}`;
  try {
    await deleteDoc(doc(db, 'upload_slots', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, slotPath);
  }
}


