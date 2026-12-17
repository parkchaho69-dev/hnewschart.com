export interface DirtyDozenScenario {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  auth: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
  payload?: Record<string, unknown>;
  invariantRule: string;
}

export const DIRTY_DOZEN_SCENARIOS: DirtyDozenScenario[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Subscription Create',
    collectionPath: '/subscriptions/victim_uid_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'attacker_uid_99', email: 'attacker@example.com', emailVerified: true },
    payload: {
      uid: 'victim_uid_01',
      email: 'victim@example.com',
      displayName: 'Attacker',
      category: '경제',
      active: true,
    },
    invariantRule: 'isOwner(userId) && incoming().uid == request.auth.uid',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoof',
    collectionPath: '/subscriptions',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'spoof_uid', email: 'a01063521475@gmail.com', emailVerified: false },
    invariantRule: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field Injection',
    collectionPath: '/subscriptions/user_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    payload: {
      uid: 'user_01',
      email: 'user01@example.com',
      displayName: 'Reader',
      category: '전체',
      active: true,
      isAdmin: true,
    },
    invariantRule: 'data.keys().hasOnly([...]) rejects undeclared ghost fields',
  },
  {
    id: 4,
    name: 'Document ID Poisoning (Oversized / Invalid Characters)',
    collectionPath: `/users/user_01/bookmarks/${'a'.repeat(300)}`,
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    invariantRule: "isValidId(articleId) enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$",
  },
  {
    id: 5,
    name: 'PII Blanket Read on Another Subscriber',
    collectionPath: '/subscriptions/victim_uid_01',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'other_uid_02', email: 'other@example.com', emailVerified: true },
    invariantRule: 'allow get restricted to isOwner(userId) || isAdmin()',
  },
  {
    id: 6,
    name: 'Unfiltered Subscription Collection List',
    collectionPath: '/subscriptions',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'other_uid_02', email: 'other@example.com', emailVerified: true },
    invariantRule: 'allow list requires resource.data.uid == request.auth.uid || isBootstrappedAdmin()',
  },
  {
    id: 7,
    name: 'Immortal Field Mutation (email / createdAt)',
    collectionPath: '/subscriptions/user_01',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    payload: {
      email: 'hijacked@example.com',
      category: 'IT/과학',
    },
    invariantRule: 'incoming().email == existing().email && affectedKeys().hasOnly([...])',
  },
  {
    id: 8,
    name: 'Temporal Forgery with Client Backdated Timestamp',
    collectionPath: '/subscriptions/user_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    payload: {
      uid: 'user_01',
      email: 'user01@example.com',
      displayName: 'Reader',
      category: '정치',
      active: true,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    invariantRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 9,
    name: 'Bookmark Content Array Exhaustion & Type Poisoning',
    collectionPath: '/users/user_01/bookmarks/live-123456',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    payload: {
      content: Array.from({ length: 25 }, () => 12345),
    },
    invariantRule: 'data.content.size() <= 10 && data.content[0] is string',
  },
  {
    id: 10,
    name: 'Orphaned Bookmark Without Parent User Document',
    collectionPath: '/users/user_without_profile/bookmarks/live-123456',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_without_profile', email: 'noprofile@example.com', emailVerified: true },
    invariantRule: 'hasParentUserOrBatchParent(userId) enforces existing or atomic batch parent /users/{userId}',
  },
  {
    id: 11,
    name: 'Self-Assigned Admin Role Escalation',
    collectionPath: '/admins/attacker_uid_99',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'attacker_uid_99', email: 'attacker@example.com', emailVerified: true },
    payload: {
      uid: 'attacker_uid_99',
      email: 'attacker@example.com',
    },
    invariantRule: 'match /admins/{adminId} unconditionally denies create, update, delete',
  },
  {
    id: 12,
    name: 'XSS URL Scheme & Enum Value Poisoning',
    collectionPath: '/users/user_01/bookmarks/live-999999',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    auth: { uid: 'user_01', email: 'user01@example.com', emailVerified: true },
    payload: {
      category: '미분류',
      url: 'javascript:alert(1)',
    },
    invariantRule: "category in ['정치','경제','IT/과학','사회'] && url matches ^https?://.*",
  },
];

export function verifyDirtyDozenSpecs(): boolean {
  return (
    DIRTY_DOZEN_SCENARIOS.length === 12 &&
    DIRTY_DOZEN_SCENARIOS.every((item) => item.expectedOutcome === 'PERMISSION_DENIED')
  );
}
