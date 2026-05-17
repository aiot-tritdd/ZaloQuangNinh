/** Dublin Core metadata (ISO 15836) */
export interface DublinCore {
  identifier: string;
  title: string;
  creator?: string;
  subject?: string[];
  description: string;
  publisher?: string;
  contributor?: string[];
  date?: string; // ISO 8601
  type: string;
  format?: string;
  source?: string;
  language: string;
  relation?: string[];
  coverage?: string;
  rights: string;
}

/** LIDO-inspired physical/classification metadata */
export interface LidoMeta {
  objectWorkType: string;
  classification?: string;
  measurements?: {
    dimension: string;
    value: string;
    unit: string;
  }[];
  eventSet?: {
    eventType: string;
    eventDate?: string;
    eventPlace?: string;
    eventDescription?: string;
  }[];
  repositoryName: string;
  repositoryLocation: string;
}

export interface Exhibit {
  id: string;
  slug: string;
  dublinCore: DublinCore;
  lido: LidoMeta;
  imageUrl?: string;
  thumbnailUrl?: string;
  audioGuideUrl?: string;
  location: {
    hall: string;
    section: string;
    displayOrder: number;
  };
  tags: string[];
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExhibitListResponse {
  data: Exhibit[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
