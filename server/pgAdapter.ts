import { Pool } from 'pg';
import crypto from 'crypto';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
} from '../shared/types.ts';

/**
 * Non-destructive PostgreSQL adapter for an existing Aiven PostgreSQL database.
 * - Reads connection URI exclusively from process.env.DATABASE_URL (never hardcoded).
 * - Never executes CREATE TABLE, ALTER TABLE, DROP TABLE, or TRUNCATE.
 * - Uses strictly parameterized SQL queries ($1, $2, ...).
 */

export interface PgStatus {
  configured: boolean;
  connected: boolean;
  tablesFound: string[];
  note: string;
}

const EXPECTED_TABLES = [
  'students',
  'student_profiles',
  'careers',
  'courses',
  'colleges',
  'scholarships',
  'opportunities',
  'career_recommendations',
  'admins',
];

let pool: Pool | null = null;
let statusCache: PgStatus = {
  configured: false,
  connected: false,
  tablesFound: [],
  note: 'DATABASE_URL not configured. Using clearly labeled sample preview dataset.',
};

function parseList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fallback to delimiter split
      }
    }
    return trimmed
      .split(/[,\n;|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function safeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !password) return false;
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hex] = parts;
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hex, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  }
  // Never match plain text passwords silently
  return false;
}

export function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function initPgAdapter(): Promise<PgStatus> {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (!rawUrl) {
    statusCache = {
      configured: false,
      connected: false,
      tablesFound: [],
      note: 'DATABASE_URL is not set in environment secrets. Running with clearly labeled sample preview data.',
    };
    return statusCache;
  }

  try {
    const useSsl =
      rawUrl.includes('sslmode=require') ||
      rawUrl.includes('aivencloud.com') ||
      process.env.DATABASE_SSL === 'true';

    pool = new Pool({
      connectionString: rawUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 6000,
    });

    const tableRes = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
    );
    const found = tableRes.rows
      .map((r: { table_name: string }) => r.table_name)
      .filter((name: string) => EXPECTED_TABLES.includes(name));

    statusCache = {
      configured: true,
      connected: true,
      tablesFound: found,
      note: `Connected to PostgreSQL (${found.length}/${EXPECTED_TABLES.length} expected tables found).`,
    };
    return statusCache;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Connection failed';
    pool = null;
    statusCache = {
      configured: true,
      connected: false,
      tablesFound: [],
      note: `PostgreSQL configured but unreachable (${msg}). Falling back to preview dataset.`,
    };
    return statusCache;
  }
}

export function getPgStatus(): PgStatus {
  return statusCache;
}

export function getPgPool(): Pool | null {
  return pool;
}

function pick(row: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val);
    }
  }
  return fallback;
}

function pickNum(row: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = row[key];
    const n = Number(val);
    if (val !== undefined && val !== null && Number.isFinite(n)) {
      return n;
    }
  }
  return fallback;
}

export async function loadCareersFromPg(): Promise<CareerItem[] | null> {
  if (!pool || !statusCache.tablesFound.includes('careers')) return null;
  const res = await pool.query('SELECT * FROM careers LIMIT 200');
  if (res.rows.length === 0) return null;
  return res.rows.map((r: Record<string, unknown>, idx: number) => ({
    id: pickNum(r, ['id', 'career_id'], idx + 1),
    title: pick(r, ['title', 'career_name', 'name'], `Career ${idx + 1}`),
    category: pick(r, ['category', 'field', 'domain'], 'Engineering & Tech'),
    overview: pick(r, ['overview', 'description', 'summary'], 'Career profile loaded from PostgreSQL.'),
    responsibilities: parseList(r['responsibilities'] ?? r['duties'] ?? r['key_responsibilities']),
    requiredSkills: parseList(r['required_skills'] ?? r['skills']),
    qualifications: pick(r, ['qualifications', 'required_qualifications', 'education', 'eligibility'], 'Relevant undergraduate degree or equivalent skills.'),
    keywords: pick(r, ['keywords', 'tags', 'required_skills', 'skills', 'description'], ''),
    opportunities: pick(r, ['opportunities', 'career_opportunities', 'industries'], 'Technology, consulting, and research organizations.'),
    futureScope: pick(r, ['future_scope', 'outlook', 'growth_scope'], 'Growing long-term demand.'),
    avgSalaryRange: pick(r, ['avg_salary_range', 'salary_range', 'average_salary'], 'Varies by experience'),
    demandOutlook: pick(r, ['demand_outlook', 'demand'], 'Active'),
    isSample: false,
  }));
}

export async function loadCoursesFromPg(): Promise<CourseItem[] | null> {
  if (!pool || !statusCache.tablesFound.includes('courses')) return null;
  const res = await pool.query('SELECT * FROM courses LIMIT 200');
  if (res.rows.length === 0) return null;
  return res.rows.map((r: Record<string, unknown>, idx: number) => ({
    id: pickNum(r, ['id', 'course_id'], idx + 1),
    title: pick(r, ['title', 'course_name', 'name'], `Course ${idx + 1}`),
    provider: pick(r, ['provider', 'institution', 'platform'], 'Higher Education Program'),
    category: pick(r, ['category', 'type', 'level'], 'Degree / Certificate'),
    duration: pick(r, ['duration', 'length'], 'Varies'),
    level: pick(r, ['level', 'difficulty'], 'Undergraduate'),
    eligibility: pick(r, ['eligibility', 'prerequisites'], 'Refer to course provider'),
    description: pick(r, ['description', 'overview'], ''),
    relatedCareerIds: [],
    relatedCareerTitles: parseList(r['related_careers'] ?? r['career_paths']),
    isSample: false,
  }));
}

export async function loadCollegesFromPg(): Promise<CollegeItem[] | null> {
  if (!pool || !statusCache.tablesFound.includes('colleges')) return null;
  const res = await pool.query('SELECT * FROM colleges LIMIT 200');
  if (res.rows.length === 0) return null;
  return res.rows.map((r: Record<string, unknown>, idx: number) => {
    const rawType = pick(r, ['college_type', 'type'], 'Private');
    const normalizedType: CollegeItem['type'] =
      rawType.toLowerCase().includes('gov')
        ? 'Government'
        : rawType.toLowerCase().includes('auto')
          ? 'Autonomous'
          : rawType.toLowerCase().includes('deem')
            ? 'Deemed University'
            : 'Private';
    return {
      id: pickNum(r, ['id', 'college_id'], idx + 1),
      name: pick(r, ['name', 'college_name', 'title'], `College ${idx + 1}`),
      location: pick(r, ['location', 'city'], 'India'),
      state: pick(r, ['state'], ''),
      type: normalizedType,
      availableCourses: parseList(r['available_courses'] ?? r['courses']),
      annualFeeRange: pick(r, ['annual_fee_range', 'fees', 'fee_range'], 'Check official site'),
      entranceExam: pick(r, ['entrance_exam', 'exam'], 'Check official site'),
      websiteUrl: safeHttpUrl(r['website_url'] ?? r['website'] ?? r['url']),
      highlights: pick(r, ['highlights', 'description', 'overview'], ''),
      isSample: false,
    };
  });
}

export async function loadScholarshipsFromPg(): Promise<ScholarshipItem[] | null> {
  if (!pool || !statusCache.tablesFound.includes('scholarships')) return null;
  const res = await pool.query('SELECT * FROM scholarships LIMIT 200');
  if (res.rows.length === 0) return null;
  return res.rows.map((r: Record<string, unknown>, idx: number) => ({
    id: pickNum(r, ['id', 'scholarship_id'], idx + 1),
    name: pick(r, ['name', 'scholarship_name', 'title'], `Scholarship ${idx + 1}`),
    provider: pick(r, ['provider', 'organization'], 'Scholarship Provider'),
    eligibility: pick(r, ['eligibility', 'eligibility_criteria'], 'Check official guidelines'),
    amount: pick(r, ['amount', 'award_amount', 'value'], 'Varies'),
    deadline: pick(r, ['deadline', 'application_deadline'], 'Check portal'),
    applicationUrl: safeHttpUrl(r['application_url'] ?? r['link'] ?? r['url']),
    category: pick(r, ['category', 'type'], 'Merit / Need'),
    verificationStatus: 'Sample Listing',
  }));
}

export async function loadOpportunitiesFromPg(): Promise<OpportunityItem[] | null> {
  if (!pool || !statusCache.tablesFound.includes('opportunities')) return null;
  const res = await pool.query('SELECT * FROM opportunities LIMIT 200');
  if (res.rows.length === 0) return null;
  return res.rows.map((r: Record<string, unknown>, idx: number) => {
    const rawType = pick(r, ['type', 'opportunity_type'], 'Internship');
    return {
      id: pickNum(r, ['id', 'opportunity_id'], idx + 1),
      title: pick(r, ['title', 'role', 'position_name'], `Opportunity ${idx + 1}`),
      company: pick(r, ['company', 'company_name', 'organization'], 'Organization'),
      location: pick(r, ['location'], 'Remote / India'),
      type: rawType.toLowerCase().includes('job') ? 'Job' : 'Internship',
      requiredSkills: parseList(r['required_skills'] ?? r['skills']),
      eligibility: pick(r, ['eligibility'], 'See official listing'),
      stipendOrSalary: pick(r, ['stipend_or_salary', 'salary', 'stipend', 'compensation'], 'See listing'),
      deadline: pick(r, ['deadline', 'application_deadline'], 'Open'),
      applicationUrl: safeHttpUrl(r['application_url'] ?? r['link'] ?? r['url']),
      verificationStatus: 'Sample Listing',
    };
  });
}
