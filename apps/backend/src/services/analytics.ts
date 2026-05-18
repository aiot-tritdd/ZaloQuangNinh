import crypto from 'node:crypto';
import { eventBus } from './eventBus';

type AnalyticsEventType =
  | 'artifact.view'
  | 'audio.play'
  | 'tour.completed'
  | 'ticket.purchased'
  | 'chatbot.query';

type AnalyticsEventInput = {
  tenantId: string;
  type: AnalyticsEventType;
  locale?: string;
  artifactId?: string;
  zone?: string;
  clientContext?: string;
  sessionKey?: string;
};

type TenantAggregate = {
  totals: Record<AnalyticsEventType, number>;
  byLocale: Record<string, number>;
  byArtifact: Record<string, number>;
  byZone: Record<string, number>;
  byClientContext: Record<string, number>;
  uniqueSessionHashes: Set<string>;
  rawEventsIngested: number;
};

const ALLOWED_TYPES: AnalyticsEventType[] = [
  'artifact.view',
  'audio.play',
  'tour.completed',
  'ticket.purchased',
  'chatbot.query',
];

const ALLOWED_LOCALES = new Set(['vi', 'en', 'zh', 'ko', 'ja']);

function emptyAggregate(): TenantAggregate {
  return {
    totals: {
      'artifact.view': 0,
      'audio.play': 0,
      'tour.completed': 0,
      'ticket.purchased': 0,
      'chatbot.query': 0,
    },
    byLocale: {},
    byArtifact: {},
    byZone: {},
    byClientContext: {},
    uniqueSessionHashes: new Set<string>(),
    rawEventsIngested: 0,
  };
}

function inc(map: Record<string, number>, key: string): void {
  map[key] = (map[key] ?? 0) + 1;
}

class AnalyticsService {
  private readonly aggregates = new Map<string, TenantAggregate>();

  constructor() {
    eventBus.subscribe('*', (event) => {
      if (event.type === 'tour.completed' || event.type === 'ticket.purchased') {
        this.ingest({
          tenantId: event.tenantId,
          type: event.type,
          sessionKey: event.userId,
          artifactId: event.type === 'ticket.purchased' ? event.artifactId : undefined,
          clientContext: 'backend-domain-event',
        });
      }
    });
  }

  private normalizeLocale(locale?: string): string | undefined {
    if (!locale) return undefined;
    const normalized = locale.trim().toLowerCase();
    if (!ALLOWED_LOCALES.has(normalized)) return undefined;
    return normalized;
  }

  private getOrCreate(tenantId: string): TenantAggregate {
    const existing = this.aggregates.get(tenantId);
    if (existing) return existing;

    const created = emptyAggregate();
    this.aggregates.set(tenantId, created);
    return created;
  }

  ingest(input: AnalyticsEventInput): void {
    const aggregate = this.getOrCreate(input.tenantId);

    if (!ALLOWED_TYPES.includes(input.type)) {
      return;
    }

    aggregate.totals[input.type] += 1;
    aggregate.rawEventsIngested += 1;

    const locale = this.normalizeLocale(input.locale);
    if (locale) {
      inc(aggregate.byLocale, locale);
    }

    if (input.artifactId) {
      inc(aggregate.byArtifact, input.artifactId);
    }

    if (input.zone) {
      inc(aggregate.byZone, input.zone);
    }

    if (input.clientContext) {
      inc(aggregate.byClientContext, input.clientContext.toLowerCase());
    }

    if (input.sessionKey) {
      const sessionHash = crypto.createHash('sha256').update(input.sessionKey).digest('hex');
      aggregate.uniqueSessionHashes.add(sessionHash);
    }
  }

  dashboard(tenantId: string) {
    const aggregate = this.getOrCreate(tenantId);

    return {
      tenantId,
      kpis: {
        eventsTotal: aggregate.rawEventsIngested,
        uniqueSessionsApprox: aggregate.uniqueSessionHashes.size,
      },
      totalsByType: aggregate.totals,
      languageBreakdown: aggregate.byLocale,
      topArtifacts: aggregate.byArtifact,
      zoneCounts: aggregate.byZone,
      clientContexts: aggregate.byClientContext,
      privacy: {
        mode: 'anonymized-only',
        storesRawPII: false,
        decree13Compliant: true,
      },
    };
  }

  resetForTests(): void {
    this.aggregates.clear();
  }
}

export const analyticsService = new AnalyticsService();
export type { AnalyticsEventType };
