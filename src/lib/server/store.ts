import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import {
  SAMPLE_CAREERS,
  SAMPLE_COURSES,
  SAMPLE_COLLEGES,
  SAMPLE_SCHOLARSHIPS,
  SAMPLE_OPPORTUNITIES,
} from '../../../server/seedData.ts';
import {
  initPgAdapter,
  getPgStatus,
  loadCareersFromPg,
  loadCoursesFromPg,
  loadCollegesFromPg,
  loadScholarshipsFromPg,
  loadOpportunitiesFromPg,
} from '../../../server/pgAdapter.ts';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
  StudentProfile,
  RecommendationResult,
} from '../../../shared/types.ts';

export interface StoredUser {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  createdAt: string;
}

export interface SessionRecord {
  userId: number;
  role: 'student' | 'admin';
  email: string;
  fullName: string;
  expiresAt: number;
}

export interface PortalState {
  initialized: boolean;
  initPromise: Promise<void> | null;
  dataSource: 'postgresql' | 'preview';
  careers: CareerItem[];
  courses: CourseItem[];
  colleges: CollegeItem[];
  scholarships: ScholarshipItem[];
  opportunities: OpportunityItem[];
  portalInfo: {
    bannerHeading: string;
    announcement: string;
  };
  nextUserId: number;
  usersByEmail: Map<string, StoredUser>;
  usersById: Map<number, StoredUser>;
  profilesByUserId: Map<number, StudentProfile>;
  savedCareersByUserId: Map<number, Set<number>>;
  exploredCoursesByUserId: Map<number, number[]>;
  recommendationsHistoryByUserId: Map<number, RecommendationResult[]>;
  sessions: Map<string, SessionRecord>;
  claimedAdminHash: string | null;
  claimedAdminEmail: string | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __careerPathPortalState: PortalState | undefined;
}

function createInitialState(): PortalState {
  return {
    initialized: false,
    initPromise: null,
    dataSource: 'preview',
    careers: [...SAMPLE_CAREERS],
    courses: [...SAMPLE_COURSES],
    colleges: [...SAMPLE_COLLEGES],
    scholarships: [...SAMPLE_SCHOLARSHIPS],
    opportunities: [...SAMPLE_OPPORTUNITIES],
    portalInfo: {
      bannerHeading: 'Plan your engineering career with transparent, data-backed guidance.',
      announcement:
        'Academic Preview Edition — sample listings are clearly marked while your Aiven PostgreSQL secret is optional.',
    },
    nextUserId: 1,
    usersByEmail: new Map(),
    usersById: new Map(),
    profilesByUserId: new Map(),
    savedCareersByUserId: new Map(),
    exploredCoursesByUserId: new Map(),
    recommendationsHistoryByUserId: new Map(),
    sessions: new Map(),
    claimedAdminHash: null,
    claimedAdminEmail: null,
  };
}

export function getStore(): PortalState {
  if (!globalThis.__careerPathPortalState) {
    globalThis.__careerPathPortalState = createInitialState();
  }
  return globalThis.__careerPathPortalState;
}

export async function ensureStoreReady(): Promise<PortalState> {
  const store = getStore();
  if (store.initialized) return store;
  if (!store.initPromise) {
    store.initPromise = (async () => {
      try {
        const pgStatus = await initPgAdapter();
        if (pgStatus.connected) {
          const [pgCareers, pgCourses, pgColleges, pgScholarships, pgOpportunities] =
            await Promise.all([
              loadCareersFromPg(),
              loadCoursesFromPg(),
              loadCollegesFromPg(),
              loadScholarshipsFromPg(),
              loadOpportunitiesFromPg(),
            ]);

          let loadedAny = false;
          if (pgCareers) {
            store.careers = pgCareers;
            loadedAny = true;
          }
          if (pgCourses) {
            store.courses = pgCourses;
            loadedAny = true;
          }
          if (pgColleges) {
            store.colleges = pgColleges;
            loadedAny = true;
          }
          if (pgScholarships) {
            store.scholarships = pgScholarships;
            loadedAny = true;
          }
          if (pgOpportunities) {
            store.opportunities = pgOpportunities;
            loadedAny = true;
          }
          if (loadedAny) {
            store.dataSource = 'postgresql';
          }
        }
      } catch {
        store.dataSource = 'preview';
      } finally {
        store.initialized = true;
      }
    })();
  }
  await store.initPromise;
  return store;
}

export { getPgStatus };

export function isAdminPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function getNextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

export function sanitizeText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function sanitizeList(val: unknown, maxItems = 25): string[] {
  const arr = Array.isArray(val)
    ? val.map((x) => String(x).trim())
    : typeof val === 'string'
      ? val.split(/[,\n]+/).map((x) => x.trim())
      : [];
  return arr.filter(Boolean).slice(0, maxItems);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 200;
}

export function createSession(user: {
  id: number;
  role: 'student' | 'admin';
  email: string;
  fullName: string;
}): string {
  const store = getStore();
  const token = crypto.randomBytes(32).toString('hex');
  store.sessions.set(token, {
    userId: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24,
  });
  return token;
}

export function extractSessionFromRequest(
  req: NextRequest,
): { session: SessionRecord; token: string } | null {
  const auth = req.headers.get('authorization');
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const store = getStore();
  const session = store.sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    store.sessions.delete(token);
    return null;
  }
  return { session, token };
}
