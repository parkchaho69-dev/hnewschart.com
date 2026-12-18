import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  DocumentData,
  QueryConstraint,
  QueryDocumentSnapshot,
  Timestamp,
  WriteBatch,
  collection,
  deleteDoc,
  doc,
  documentId,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ArticleSectionCategory,
  NewsArticle,
  NewsCategory,
} from '../types/news';

export const ADMIN_EMAIL = 'a01063521475@gmail.com';
export const BOOKMARKS_PAGE_SIZE = 20;
export const SUBSCRIPTIONS_PAGE_SIZE = 20;
export const WATCHLIST_MAX_ITEMS = 10;
const FIRESTORE_BATCH_LIMIT = 450;

const app = initializeApp(firebaseConfig);
export const db =
  typeof window !== 'undefined'
    ? initializeFirestore(
        app,
        { experimentalForceLongPolling: true },
        firebaseConfig.firestoreDatabaseId
      )
    : getFirestore(app, firebaseConfig.firestoreDatabaseId);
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

export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    typeof (error as { code?: unknown })?.code === 'string'
      ? (error as { code: string }).code
      : '';
  const message = error instanceof Error ? error.message : String(error || '');
  return (
    code === 'unavailable' ||
    message.includes('the client is offline') ||
    message.includes('Could not reach Cloud Firestore backend')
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

function clampNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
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

// Session cache avoids redundant getDoc(users/{uid}) reads on every auth tick or write
const verifiedProfileDisplayNames = new Map<string, string>();

export function clearCachedUserProfile(uid?: string): void {
  if (uid) {
    verifiedProfileDisplayNames.delete(uid);
  } else {
    verifiedProfileDisplayNames.clear();
  }
}

async function stageUserProfileInBatch(
  user: User,
  batch: WriteBatch
): Promise<void> {
  if (!user.uid || !isValidDocId(user.uid)) {
    throw new Error('유효하지 않은 사용자 식별자입니다.');
  }
  const safeDisplayName = clampString(user.displayName || user.email || '', 100);
  if (verifiedProfileDisplayNames.get(user.uid) === safeDisplayName) {
    return;
  }

  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (!existingSnap.exists()) {
    batch.set(profileRef, {
      uid: user.uid,
      displayName: safeDisplayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (existingSnap.data()?.displayName !== safeDisplayName) {
    batch.update(profileRef, {
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    });
  }

  verifiedProfileDisplayNames.set(user.uid, safeDisplayName);
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.uid || !isValidDocId(user.uid)) {
    throw new Error('유효하지 않은 사용자 식별자입니다.');
  }

  const safeDisplayName = clampString(user.displayName || user.email || '', 100);
  if (verifiedProfileDisplayNames.get(user.uid) === safeDisplayName) {
    return;
  }

  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(profileRef);
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn(`Firestore offline while reading ${profilePath}; skipping profile sync.`);
      return;
    }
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
      verifiedProfileDisplayNames.set(user.uid, safeDisplayName);
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        console.warn(`Firestore offline while creating ${profilePath}; skipping profile sync.`);
        return;
      }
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
      if (isFirestoreOfflineError(error)) {
        console.warn(`Firestore offline while updating ${profilePath}; skipping profile sync.`);
        return;
      }
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }
  }
  verifiedProfileDisplayNames.set(user.uid, safeDisplayName);
}

export async function syncUserDisplayNameBatch(user: User): Promise<void> {
  if (!user.uid || !isValidDocId(user.uid)) return;
  const safeDisplayName = clampString(user.displayName || user.email || '', 100);
  const profileRef = doc(db, 'users', user.uid);
  const subRef = doc(db, 'subscriptions', user.uid);

  try {
    const [profileSnap, subSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(subRef),
    ]);

    const batch = writeBatch(db);
    let hasWrites = false;

    if (!profileSnap.exists()) {
      batch.set(profileRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    } else if (profileSnap.data()?.displayName !== safeDisplayName) {
      batch.update(profileRef, {
        displayName: safeDisplayName,
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }

    if (subSnap.exists() && subSnap.data()?.displayName !== safeDisplayName) {
      batch.update(subRef, {
        displayName: clampString(user.displayName || '', 100),
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }

    if (hasWrites) {
      await batch.commit();
    }
    verifiedProfileDisplayNames.set(user.uid, safeDisplayName);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function fetchUserSubscription(
  user: User
): Promise<FirestoreSubscription | null> {
  if (!user.uid || !isValidDocId(user.uid)) return null;
  const subPath = `subscriptions/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'subscriptions', user.uid));
    if (!snap.exists()) return null;
    return snap.data() as FirestoreSubscription;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, subPath);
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

  const safeCategory: NewsCategory = VALID_SUBSCRIPTION_CATEGORIES.includes(
    category
  )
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

  const batch = writeBatch(db);
  await stageUserProfileInBatch(user, batch);

  if (existingSnap.exists()) {
    batch.update(subRef, {
      category: safeCategory,
      active,
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(subRef, {
      uid: user.uid,
      email: safeEmail,
      displayName: safeDisplayName,
      category: safeCategory,
      active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, subPath);
  }
}

export interface SubscriptionStatsSummary {
  total: number;
  active: number;
  byCategory: Record<NewsCategory, number>;
}

export async function fetchSubscriptionStatsFromFirestore(): Promise<SubscriptionStatsSummary> {
  const subsCol = collection(db, 'subscriptions');
  try {
    const [totalSnap, activeSnap, ...categorySnaps] = await Promise.all([
      getCountFromServer(subsCol),
      getCountFromServer(query(subsCol, where('active', '==', true))),
      ...VALID_SUBSCRIPTION_CATEGORIES.map((cat) =>
        getCountFromServer(
          query(
            subsCol,
            where('active', '==', true),
            where('category', '==', cat)
          )
        )
      ),
    ]);

    const byCategory: Record<NewsCategory, number> = {
      전체: 0,
      정치: 0,
      경제: 0,
      'IT/과학': 0,
      사회: 0,
    };
    VALID_SUBSCRIPTION_CATEGORIES.forEach((cat, idx) => {
      byCategory[cat] = categorySnaps[idx]?.data().count ?? 0;
    });

    return {
      total: totalSnap.data().count,
      active: activeSnap.data().count,
      byCategory,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscriptions');
  }
}

export interface SubscriptionsPageResult {
  items: FirestoreSubscription[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchSubscriptionsPage(options?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  categoryFilter?: NewsCategory | 'ALL';
  activeFilter?: 'all' | 'active' | 'inactive';
}): Promise<SubscriptionsPageResult> {
  const pageSize = Math.min(100, Math.max(1, options?.pageSize ?? SUBSCRIPTIONS_PAGE_SIZE));
  const constraints: QueryConstraint[] = [];

  if (options?.activeFilter === 'active') {
    constraints.push(where('active', '==', true));
  } else if (options?.activeFilter === 'inactive') {
    constraints.push(where('active', '==', false));
  }

  if (
    options?.categoryFilter &&
    options.categoryFilter !== 'ALL' &&
    VALID_SUBSCRIPTION_CATEGORIES.includes(options.categoryFilter)
  ) {
    constraints.push(where('category', '==', options.categoryFilter));
  }

  constraints.push(orderBy('updatedAt', 'desc'), orderBy(documentId(), 'desc'));
  if (options?.cursor) {
    constraints.push(startAfter(options.cursor));
  }
  constraints.push(limit(pageSize + 1));

  try {
    const snap = await getDocs(query(collection(db, 'subscriptions'), ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => d.data() as FirestoreSubscription);
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;
    return { items, lastDoc, hasMore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscriptions');
  }
}

export async function fetchAllSubscriptionsForExport(options?: {
  categoryFilter?: NewsCategory | 'ALL';
  activeFilter?: 'all' | 'active' | 'inactive';
}): Promise<FirestoreSubscription[]> {
  const collected: FirestoreSubscription[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  let hasMore = true;

  while (hasMore) {
    const page = await fetchSubscriptionsPage({
      pageSize: 100,
      cursor,
      categoryFilter: options?.categoryFilter,
      activeFilter: options?.activeFilter,
    });
    collected.push(...page.items);
    cursor = page.lastDoc;
    hasMore = page.hasMore && cursor !== null;
  }

  return collected;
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

export async function adminBatchSetSubscriptionsActive(
  targetUids: string[],
  active: boolean
): Promise<void> {
  const validUids = Array.from(new Set(targetUids)).filter(isValidDocId);
  if (validUids.length === 0) return;

  for (let i = 0; i < validUids.length; i += FIRESTORE_BATCH_LIMIT) {
    const chunk = validUids.slice(i, i + FIRESTORE_BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const uid of chunk) {
      batch.update(doc(db, 'subscriptions', uid), {
        active,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'subscriptions');
    }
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

export async function adminBatchDeleteSubscriptions(
  targetUids: string[]
): Promise<void> {
  const validUids = Array.from(new Set(targetUids)).filter(isValidDocId);
  if (validUids.length === 0) return;

  for (let i = 0; i < validUids.length; i += FIRESTORE_BATCH_LIMIT) {
    const chunk = validUids.slice(i, i + FIRESTORE_BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const uid of chunk) {
      batch.delete(doc(db, 'subscriptions', uid));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'subscriptions');
    }
  }
}

function mapBookmarkDocToArticle(
  item: QueryDocumentSnapshot<DocumentData>
): NewsArticle {
  const data = item.data();
  return {
    id: String(data.articleId || item.id),
    category: data.category,
    press: String(data.press || ''),
    pressInitial: String(data.pressInitial || ''),
    title: String(data.title || ''),
    summary: String(data.summary || ''),
    content: Array.isArray(data.content)
      ? data.content.filter((line): line is string => typeof line === 'string')
      : [],
    publishedAt: String(data.publishedAt || ''),
    publishedMinutesAgo: Number(data.publishedMinutesAgo ?? 0),
    readMinutes: Number(data.readMinutes ?? 2),
    chartRank: Number(data.chartRank ?? 1),
    reporter: String(data.reporter || ''),
    url: data.url ? String(data.url) : undefined,
    imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
    imageAlt: String(data.imageAlt || ''),
  };
}

export async function fetchUserBookmarksCount(user: User): Promise<number> {
  if (!user.uid || !isValidDocId(user.uid)) return 0;
  const bookmarksPath = `users/${user.uid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('uid', '==', user.uid)
    );
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn(`Firestore offline while counting ${bookmarksPath}.`);
      return 0;
    }
    handleFirestoreError(error, OperationType.LIST, bookmarksPath);
  }
}

export interface BookmarksPageResult {
  items: NewsArticle[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchUserBookmarksPage(
  user: User,
  options?: {
    pageSize?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
  }
): Promise<BookmarksPageResult> {
  if (!user.uid || !isValidDocId(user.uid)) {
    return { items: [], lastDoc: null, hasMore: false };
  }
  const pageSize = Math.min(50, Math.max(1, options?.pageSize ?? BOOKMARKS_PAGE_SIZE));
  const bookmarksPath = `users/${user.uid}/bookmarks`;

  const constraints: QueryConstraint[] = [
    where('uid', '==', user.uid),
    orderBy('savedAt', 'desc'),
    orderBy(documentId(), 'desc'),
  ];
  if (options?.cursor) {
    constraints.push(startAfter(options.cursor));
  }
  constraints.push(limit(pageSize + 1));

  try {
    const snap = await getDocs(
      query(collection(db, 'users', user.uid, 'bookmarks'), ...constraints)
    );
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map(mapBookmarkDocToArticle);
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;
    return { items, lastDoc, hasMore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, bookmarksPath);
  }
}

export async function saveBookmarkToFirestore(
  user: User,
  article: NewsArticle
): Promise<NewsArticle> {
  if (!isValidDocId(user.uid) || !isValidDocId(article.id)) {
    throw new Error('유효하지 않은 기사 또는 사용자 식별자입니다.');
  }

  const safeCategory: ArticleSectionCategory = VALID_ARTICLE_CATEGORIES.includes(
    article.category
  )
    ? article.category
    : '사회';

  const safePress = clampString(article.press || '뉴스', 80) || '뉴스';
  const safePressInitial = clampString(article.pressInitial || '뉴', 8) || '뉴';
  const safeTitle = clampString(article.title, 300) || '제목 없음';
  const safeLinkGuide = `${safePress} · ${safeCategory} 원문 링크`;
  const safePublishedAt = clampString(article.publishedAt, 64);
  const safePublishedMinutesAgo = clampNumber(
    article.publishedMinutesAgo,
    0,
    10000000,
    0
  );
  const safeReadMinutes = clampNumber(article.readMinutes, 1, 120, 2);
  const safeChartRank = clampNumber(article.chartRank, 1, 500, 1);
  const safeReporter = clampString(article.reporter, 80);
  const safeUrl = sanitizeHttpUrl(article.url);
  const safeImageAlt = clampString(`${safePress} - ${article.title}`, 300);

  const bookmarkPath = `users/${user.uid}/bookmarks/${article.id}`;
  const bookmarkRef = doc(db, 'users', user.uid, 'bookmarks', article.id);

  // Batch parent profile ensure + bookmark create in one atomic commit
  const batch = writeBatch(db);
  await stageUserProfileInBatch(user, batch);
  batch.set(bookmarkRef, {
    uid: user.uid,
    articleId: article.id,
    category: safeCategory,
    press: safePress,
    pressInitial: safePressInitial,
    title: safeTitle,
    summary: safeLinkGuide,
    content: [safeLinkGuide],
    publishedAt: safePublishedAt,
    publishedMinutesAgo: safePublishedMinutesAgo,
    readMinutes: safeReadMinutes,
    chartRank: safeChartRank,
    reporter: safeReporter,
    url: safeUrl,
    imageUrl: '',
    imageAlt: safeImageAlt,
    savedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bookmarkPath);
  }

  return {
    id: article.id,
    category: safeCategory,
    press: safePress,
    pressInitial: safePressInitial,
    title: safeTitle,
    summary: safeLinkGuide,
    content: [safeLinkGuide],
    publishedAt: safePublishedAt,
    publishedMinutesAgo: safePublishedMinutesAgo,
    readMinutes: safeReadMinutes,
    chartRank: safeChartRank,
    reporter: safeReporter,
    url: safeUrl || undefined,
    imageUrl: undefined,
    imageAlt: safeImageAlt,
  };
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

export async function batchRemoveBookmarksFromFirestore(
  user: User,
  articleIds: string[]
): Promise<void> {
  if (!isValidDocId(user.uid)) {
    throw new Error('유효하지 않은 사용자 식별자입니다.');
  }
  const validIds = Array.from(new Set(articleIds)).filter(isValidDocId);
  if (validIds.length === 0) return;

  const bookmarksPath = `users/${user.uid}/bookmarks`;
  for (let i = 0; i < validIds.length; i += FIRESTORE_BATCH_LIMIT) {
    const chunk = validIds.slice(i, i + FIRESTORE_BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'users', user.uid, 'bookmarks', id));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, bookmarksPath);
    }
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

export async function fetchWatchlistKeywordsFromFirestore(
  user: User
): Promise<WatchlistKeyword[]> {
  if (!user.uid || !isValidDocId(user.uid)) return [];
  const watchPath = `users/${user.uid}/watchlist`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'watchlist'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc'),
      orderBy(documentId(), 'desc'),
      limit(WATCHLIST_MAX_ITEMS)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((item) => {
        const data = item.data();
        return {
          keywordId: String(data.keywordId || item.id),
          keyword: String(data.keyword || ''),
          createdAt: data.createdAt as Timestamp | undefined,
        };
      })
      .filter((item) => Boolean(item.keyword));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, watchPath);
  }
}

export async function addWatchlistKeywordToFirestore(
  user: User,
  rawKeyword: string
): Promise<WatchlistKeyword> {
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

  const watchPath = `users/${user.uid}/watchlist/${keywordId}`;
  const batch = writeBatch(db);
  await stageUserProfileInBatch(user, batch);
  batch.set(doc(db, 'users', user.uid, 'watchlist', keywordId), {
    uid: user.uid,
    keywordId,
    keyword,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, watchPath);
  }

  return {
    keywordId,
    keyword,
    createdAt: Timestamp.now(),
  };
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

export type UploadSlotCategory =
  | '기획/공지'
  | '정치'
  | '경제'
  | 'IT/과학'
  | '사회';
export type UploadSlotMediaType = 'none' | 'image' | 'youtube' | 'embed' | 'file';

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
  fileUrl: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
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
  fileUrl?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSizeBytes?: number;
  rightsConfirmed: boolean;
  published: boolean;
}

export function getUploadSlotId(slotNumber: number): string {
  const n = Math.min(10, Math.max(1, Math.trunc(slotNumber)));
  return `slot_${String(n).padStart(2, '0')}`;
}

const UPLOAD_SPACE_LOCAL_MEDIA_REGEX =
  /^\/api\/upload-space\/media\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/;

function sanitizeUploadSlotMediaUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (UPLOAD_SPACE_LOCAL_MEDIA_REGEX.test(trimmed)) {
    return trimmed.length <= 1024 ? trimmed : '';
  }
  return sanitizeHttpUrl(trimmed);
}

function parseUploadSlotDoc(
  docId: string,
  raw: Record<string, unknown>
): FirestoreUploadSlot | null {
  const numMatch = docId.match(/^slot_(0[1-9]|10)$/);
  const slotNumber =
    typeof raw.slotNumber === 'number' &&
    Number.isInteger(raw.slotNumber) &&
    raw.slotNumber >= 1 &&
    raw.slotNumber <= 10
      ? raw.slotNumber
      : numMatch
        ? Number.parseInt(numMatch[1], 10)
        : 0;
  if (slotNumber < 1 || slotNumber > 10) return null;

  const category: UploadSlotCategory = UPLOAD_SLOT_CATEGORIES.includes(
    raw.category as UploadSlotCategory
  )
    ? (raw.category as UploadSlotCategory)
    : '기획/공지';

  const mediaType: UploadSlotMediaType =
    raw.mediaType === 'image' ||
    raw.mediaType === 'youtube' ||
    raw.mediaType === 'embed' ||
    raw.mediaType === 'file'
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
    fileUrl: typeof raw.fileUrl === 'string' ? raw.fileUrl : '',
    fileName: typeof raw.fileName === 'string' ? raw.fileName : '',
    fileMimeType: typeof raw.fileMimeType === 'string' ? raw.fileMimeType : '',
    fileSizeBytes:
      typeof raw.fileSizeBytes === 'number' && Number.isFinite(raw.fileSizeBytes)
        ? Math.max(0, Math.trunc(raw.fileSizeBytes))
        : 0,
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
      orderBy('slotNumber', 'asc'),
      limit(10)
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
    return items;
  } catch (error) {
    console.warn('Unable to load published upload_slots from Firestore:', error);
    return [];
  }
}

export async function fetchAllUploadSlotsForAdmin(): Promise<
  FirestoreUploadSlot[]
> {
  const colPath = 'upload_slots';
  try {
    const q = query(
      collection(db, 'upload_slots'),
      orderBy('slotNumber', 'asc'),
      limit(10)
    );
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
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUploadSlotToFirestore(
  input: UploadSlotSaveInput
): Promise<FirestoreUploadSlot> {
  const slotNumber = Math.trunc(input.slotNumber);
  if (!Number.isInteger(slotNumber) || slotNumber < 1 || slotNumber > 10) {
    throw new Error('슬롯 번호는 1번부터 10번까지만 선택할 수 있습니다.');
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
    input.mediaType === 'image' ||
    input.mediaType === 'youtube' ||
    input.mediaType === 'embed' ||
    input.mediaType === 'file'
      ? input.mediaType
      : 'none';
  const safeYoutubeId =
    mediaType === 'youtube' && YOUTUBE_ID_REGEX.test(input.youtubeId.trim())
      ? input.youtubeId.trim()
      : '';
  const safeFileUrl =
    mediaType === 'file' ? sanitizeUploadSlotMediaUrl(input.fileUrl) : '';
  const safeFileName =
    mediaType === 'file' && safeFileUrl ? clampString(input.fileName, 180) : '';
  const safeFileMimeType =
    mediaType === 'file' && safeFileUrl
      ? clampString(input.fileMimeType, 120)
      : '';
  const safeFileSizeBytes =
    mediaType === 'file' && safeFileUrl
      ? Math.trunc(clampNumber(input.fileSizeBytes, 0, 52428800, 0))
      : 0;
  const safeImageUrl =
    mediaType === 'image' || mediaType === 'embed'
      ? sanitizeUploadSlotMediaUrl(input.imageUrl)
      : mediaType === 'file' && safeFileMimeType.startsWith('image/')
        ? safeFileUrl
        : safeYoutubeId
          ? `https://i.ytimg.com/vi/${safeYoutubeId}/hqdefault.jpg`
          : '';

  const payload = {
    id: slotId,
    slotNumber,
    category,
    title,
    body: clampString(input.body, 2000),
    author:
      clampString(input.author || 'H뉴스차트 편집부', 60) ||
      'H뉴스차트 편집부',
    mediaType,
    imageUrl: safeImageUrl,
    youtubeId: safeYoutubeId,
    linkUrl: sanitizeHttpUrl(input.linkUrl),
    fileUrl: safeFileUrl,
    fileName: safeFileName,
    fileMimeType: safeFileMimeType,
    fileSizeBytes: safeFileSizeBytes,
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
  if (!Number.isInteger(n) || n < 1 || n > 10) {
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
