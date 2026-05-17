import crypto from 'node:crypto';

export type Role = 'visitor' | 'staff' | 'content-admin' | 'system-admin';

type UserRecord = {
  id: string;
  username: string;
  password: string;
  role: Role;
  mfaSecret?: string;
};

type LoginFailure = {
  count: number;
  lockedUntil?: number;
};

type SessionRecord = {
  userId: string;
  role: Role;
  accessToken: string;
  refreshToken: string;
  issuedAt: number;
  accessExpiresAt: number;
  refreshExpiresAt: number;
  hardExpiresAt: number;
};

export type AuthSessionView = {
  accessToken: string;
  refreshToken: string;
  role: Role;
  accessExpiresAt: string;
  refreshExpiresAt: string;
};

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'MFA_REQUIRED'
  | 'MFA_INVALID'
  | 'ACCOUNT_LOCKED'
  | 'INVALID_REFRESH_TOKEN'
  | 'SESSION_EXPIRED';

export class AuthError extends Error {
  code: AuthErrorCode;
  statusCode: number;

  constructor(code: AuthErrorCode, message: string, statusCode: number) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
  }
}

const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const VISITOR_ACCESS_MS = 60 * 60 * 1000;
const VISITOR_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const STAFF_HARD_TIMEOUT_MS = 8 * 60 * 60 * 1000;

const users: UserRecord[] = [
  { id: 'u-visitor-01', username: 'visitor', password: 'visitor-pass', role: 'visitor' },
  {
    id: 'u-staff-01',
    username: 'staff',
    password: 'staff-pass',
    role: 'staff',
    mfaSecret: 'STAFFTOPSECRET',
  },
  {
    id: 'u-admin-01',
    username: 'sysadmin',
    password: 'sysadmin-pass',
    role: 'system-admin',
    mfaSecret: 'ADMINTOPSECRET',
  },
];

const failures = new Map<string, LoginFailure>();
const accessIndex = new Map<string, SessionRecord>();
const refreshIndex = new Map<string, SessionRecord>();

let nowProvider = () => Date.now();

function now(): number {
  return nowProvider();
}

function generateOtp(secret: string, at: number): string {
  const counter = Math.floor(at / 30000);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac('sha1', secret).update(buf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1000000).padStart(6, '0');
}

function verifyOtp(secret: string, otp: string): boolean {
  const current = now();
  const slots = [current - 30000, current, current + 30000];
  return slots.some((slot) => generateOtp(secret, slot) === otp);
}

function checkAndIncrementFailures(username: string, failure: boolean): void {
  const entry = failures.get(username);

  if (!failure) {
    failures.delete(username);
    return;
  }

  if (!entry) {
    failures.set(username, { count: 1 });
    return;
  }

  const nextCount = entry.count + 1;
  if (nextCount >= LOCKOUT_THRESHOLD) {
    failures.set(username, { count: nextCount, lockedUntil: now() + LOCKOUT_WINDOW_MS });
    return;
  }

  failures.set(username, { count: nextCount });
}

function assertNotLocked(username: string): void {
  const entry = failures.get(username);
  if (!entry?.lockedUntil) {
    return;
  }

  if (entry.lockedUntil <= now()) {
    failures.delete(username);
    return;
  }

  throw new AuthError('ACCOUNT_LOCKED', 'Account locked due to repeated failed logins', 423);
}

function createSession(user: UserRecord): SessionRecord {
  const issuedAt = now();
  const accessToken = crypto.randomUUID();
  const refreshToken = crypto.randomUUID();
  const isVisitor = user.role === 'visitor';
  const accessExpiresAt = issuedAt + VISITOR_ACCESS_MS;
  const refreshExpiresAt = issuedAt + VISITOR_REFRESH_MS;
  const hardExpiresAt = isVisitor ? refreshExpiresAt : issuedAt + STAFF_HARD_TIMEOUT_MS;

  const record: SessionRecord = {
    userId: user.id,
    role: user.role,
    accessToken,
    refreshToken,
    issuedAt,
    accessExpiresAt,
    refreshExpiresAt,
    hardExpiresAt,
  };

  accessIndex.set(accessToken, record);
  refreshIndex.set(refreshToken, record);
  return record;
}

export function login(username: string, password: string, otp?: string): AuthSessionView {
  assertNotLocked(username);

  const user = users.find((item) => item.username === username);
  if (!user || user.password !== password) {
    checkAndIncrementFailures(username, true);
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid username or password', 401);
  }

  if (user.role !== 'visitor') {
    if (!otp) {
      throw new AuthError('MFA_REQUIRED', 'MFA OTP is required for staff accounts', 401);
    }
    if (!user.mfaSecret || !verifyOtp(user.mfaSecret, otp)) {
      checkAndIncrementFailures(username, true);
      throw new AuthError('MFA_INVALID', 'Invalid MFA OTP', 401);
    }
  }

  checkAndIncrementFailures(username, false);
  const session = createSession(user);
  return {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    role: session.role,
    accessExpiresAt: new Date(session.accessExpiresAt).toISOString(),
    refreshExpiresAt: new Date(session.refreshExpiresAt).toISOString(),
  };
}

export function refresh(refreshToken: string): AuthSessionView {
  const existing = refreshIndex.get(refreshToken);
  if (!existing) {
    throw new AuthError('INVALID_REFRESH_TOKEN', 'Invalid refresh token', 401);
  }

  if (now() > existing.refreshExpiresAt || now() > existing.hardExpiresAt) {
    accessIndex.delete(existing.accessToken);
    refreshIndex.delete(existing.refreshToken);
    throw new AuthError('SESSION_EXPIRED', 'Refresh token expired', 401);
  }

  accessIndex.delete(existing.accessToken);

  const newAccessToken = crypto.randomUUID();
  existing.accessToken = newAccessToken;
  existing.accessExpiresAt = now() + VISITOR_ACCESS_MS;
  accessIndex.set(newAccessToken, existing);

  return {
    accessToken: existing.accessToken,
    refreshToken: existing.refreshToken,
    role: existing.role,
    accessExpiresAt: new Date(existing.accessExpiresAt).toISOString(),
    refreshExpiresAt: new Date(existing.refreshExpiresAt).toISOString(),
  };
}

export function validateAccessToken(accessToken: string): { userId: string; role: Role } {
  const session = accessIndex.get(accessToken);
  if (!session) {
    throw new AuthError('SESSION_EXPIRED', 'Access token invalid', 401);
  }

  if (now() > session.accessExpiresAt || now() > session.hardExpiresAt) {
    accessIndex.delete(session.accessToken);
    refreshIndex.delete(session.refreshToken);
    throw new AuthError('SESSION_EXPIRED', 'Session expired', 401);
  }

  return { userId: session.userId, role: session.role };
}

export function generateTestOtpFor(username: string): string {
  const user = users.find((item) => item.username === username);
  if (!user?.mfaSecret) {
    throw new Error('User does not have MFA configured');
  }
  return generateOtp(user.mfaSecret, now());
}

export function setAuthNowForTests(epochMs: number | null): void {
  nowProvider = epochMs == null ? () => Date.now() : () => epochMs;
}

export function resetAuthStateForTests(): void {
  failures.clear();
  accessIndex.clear();
  refreshIndex.clear();
  nowProvider = () => Date.now();
}
