import crypto from 'node:crypto';

type LanguageCode = 'vi' | 'en' | 'zh' | 'ko' | 'ja';

type ConsentRecord = {
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

type SubjectProfile = {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: LanguageCode;
  createdAt: string;
  lastLoginAt: string;
  consents: ConsentRecord;
};

type DeletionTicket = {
  requestId: string;
  userId: string;
  status: 'queued';
  requestedAt: string;
  purgeAfter: string;
};

const RETENTION_DAYS = 30;

const subjectProfiles = new Map<string, SubjectProfile>([
  [
    'u-visitor-01',
    {
      userId: 'u-visitor-01',
      fullName: 'Nguyen Van A',
      email: 'visitor@example.vn',
      phone: '+84901234567',
      preferredLanguage: 'vi',
      createdAt: '2026-04-20T08:00:00.000Z',
      lastLoginAt: '2026-05-17T09:00:00.000Z',
      consents: {
        analytics: true,
        marketing: false,
        updatedAt: '2026-04-20T08:01:00.000Z',
      },
    },
  ],
  [
    'u-staff-01',
    {
      userId: 'u-staff-01',
      fullName: 'Tran Thi B',
      email: 'staff@example.vn',
      phone: '+84907654321',
      preferredLanguage: 'en',
      createdAt: '2026-04-01T01:10:00.000Z',
      lastLoginAt: '2026-05-17T09:05:00.000Z',
      consents: {
        analytics: true,
        marketing: false,
        updatedAt: '2026-04-01T01:20:00.000Z',
      },
    },
  ],
]);

const deletionTickets = new Map<string, DeletionTicket>();

function nowIso(): string {
  return new Date().toISOString();
}

function plusDaysIso(days: number): string {
  const value = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return value.toISOString();
}

export function exportSubjectData(userId: string): {
  generatedAt: string;
  format: 'json';
  profile: SubjectProfile;
  privacy: {
    analyticsStorage: 'anonymized';
    decree13Compliant: true;
  };
} {
  const profile = subjectProfiles.get(userId);
  if (!profile) {
    throw new Error('PROFILE_NOT_FOUND');
  }

  return {
    generatedAt: nowIso(),
    format: 'json',
    profile,
    privacy: {
      analyticsStorage: 'anonymized',
      decree13Compliant: true,
    },
  };
}

export function queueSubjectDeletion(userId: string): DeletionTicket {
  const existing = Array.from(deletionTickets.values()).find((ticket) => ticket.userId === userId);
  if (existing) {
    return existing;
  }

  const ticket: DeletionTicket = {
    requestId: crypto.randomUUID(),
    userId,
    status: 'queued',
    requestedAt: nowIso(),
    purgeAfter: plusDaysIso(RETENTION_DAYS),
  };

  deletionTickets.set(ticket.requestId, ticket);
  return ticket;
}

export function resetAccountStateForTests(): void {
  deletionTickets.clear();
}
