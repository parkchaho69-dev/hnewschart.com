import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request } from 'express';

export const ADMIN_EMAIL = 'a01063521475@gmail.com';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: true;
  name: string;
}

interface JwkKey {
  kid: string;
  kty: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
  x5c?: string[];
}

interface JwkCache {
  keys: Map<string, crypto.KeyObject>;
  expiresAt: number;
}

const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let jwkCache: JwkCache | null = null;
let cachedProjectId: string | null = null;

function getFirebaseProjectId(baseDir: string): string {
  if (cachedProjectId) return cachedProjectId;
  const configPath = path.resolve(baseDir, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: unknown };
  if (typeof parsed.projectId !== 'string' || !parsed.projectId.trim()) {
    throw new Error('Firebase projectId is missing in firebase-applet-config.json');
  }
  cachedProjectId = parsed.projectId.trim();
  return cachedProjectId;
}

async function getFirebasePublicKeys(): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now();
  if (jwkCache && now < jwkCache.expiresAt && jwkCache.keys.size > 0) {
    return jwkCache.keys;
  }

  const response = await fetch(FIREBASE_JWKS_URL, {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase JWKs (${response.status})`);
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.min(3600, Math.max(60, Number(maxAgeMatch[1]))) : 300;

  const data = (await response.json()) as { keys?: JwkKey[] };
  const keyMap = new Map<string, crypto.KeyObject>();
  for (const jwk of data.keys || []) {
    if (!jwk.kid) continue;
    try {
      const keyObj = crypto.createPublicKey({
        key: jwk as unknown as crypto.JsonWebKey,
        format: 'jwk',
      });
      keyMap.set(jwk.kid, keyObj);
    } catch {
      // Skip unsupported key entries
    }
  }

  if (keyMap.size === 0) {
    throw new Error('No valid Firebase public keys available');
  }

  jwkCache = {
    keys: keyMap,
    expiresAt: now + ttlSeconds * 1000,
  };
  return keyMap;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const json = Buffer.from(segment, 'base64url').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(
  idToken: string,
  baseDir: string
): Promise<VerifiedFirebaseUser | null> {
  const parts = idToken.trim().split('.');
  if (parts.length !== 3) return null;
  const [headerSeg, payloadSeg, sigSeg] = parts;

  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(headerSeg);
  const payload = decodeBase64UrlJson<{
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
    email?: unknown;
    email_verified?: unknown;
    name?: unknown;
  }>(payloadSeg);

  if (!header || !payload) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const projectId = getFirebaseProjectId(baseDir);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId || payload.iss !== expectedIssuer) {
    return null;
  }
  if (
    typeof payload.sub !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.sub)
  ) {
    return null;
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return null;
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    return null;
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    return null;
  }
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    return null;
  }

  const keys = await getFirebasePublicKeys();
  const publicKey = keys.get(header.kid);
  if (!publicKey) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();

  const signatureValid = verifier.verify(
    publicKey,
    Buffer.from(sigSeg, 'base64url')
  );
  if (!signatureValid) return null;

  return {
    uid: payload.sub,
    email: payload.email.trim(),
    emailVerified: true,
    name: typeof payload.name === 'string' ? payload.name.trim().slice(0, 100) : '',
  };
}

export async function requireFirebaseUser(
  req: Request,
  baseDir: string
): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.length > 8192) return null;

  try {
    return await verifyFirebaseIdToken(token, baseDir);
  } catch {
    return null;
  }
}
