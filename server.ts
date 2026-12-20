import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  SAMPLE_CAREERS,
  SAMPLE_COURSES,
  SAMPLE_COLLEGES,
  SAMPLE_SCHOLARSHIPS,
  SAMPLE_OPPORTUNITIES,
} from './server/seedData.ts';
import { recommendCareers } from './server/tfidf.ts';
import {
  initPgAdapter,
  getPgStatus,
  loadCareersFromPg,
  loadCoursesFromPg,
  loadCollegesFromPg,
  loadScholarshipsFromPg,
  loadOpportunitiesFromPg,
  hashPassword,
  verifyPassword,
  constantTimeEquals,
  safeHttpUrl,
} from './server/pgAdapter.ts';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
  StudentProfile,
  RecommendationResult,
  AssessmentInput,
  FlaskFileEntry,
} from './shared/types.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// In-memory application state (seeded from PostgreSQL when DATABASE_URL is connected, or clearly labeled sample data)
let dataSource: 'postgresql' | 'preview' = 'preview';
let careers: CareerItem[] = [...SAMPLE_CAREERS];
let courses: CourseItem[] = [...SAMPLE_COURSES];
let colleges: CollegeItem[] = [...SAMPLE_COLLEGES];
let scholarships: ScholarshipItem[] = [...SAMPLE_SCHOLARSHIPS];
let opportunities: OpportunityItem[] = [...SAMPLE_OPPORTUNITIES];
let portalInfo = {
  bannerHeading: 'Plan your engineering career with transparent, data-backed guidance.',
  announcement: 'Academic Preview Edition — sample listings are clearly marked while your Aiven PostgreSQL secret is optional.',
};

interface StoredUser {
  id: number;
  fullName: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  createdAt: string;
}

interface SessionRecord {
  userId: number;
  role: 'student' | 'admin';
  email: string;
  fullName: string;
  expiresAt: number;
}

let nextUserId = 1;
const usersByEmail = new Map<string, StoredUser>();
const usersById = new Map<number, StoredUser>();
const profilesByUserId = new Map<number, StudentProfile>();
const savedCareersByUserId = new Map<number, Set<number>>();
const exploredCoursesByUserId = new Map<number, number[]>();
const recommendationsHistoryByUserId = new Map<number, RecommendationResult[]>();
const sessions = new Map<string, SessionRecord>();

// One-time admin claim fallback when process.env.ADMIN_PASSCODE is unset
let claimedAdminHash: string | null = null;
let claimedAdminEmail: string | null = null;

function isAdminPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function getNextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function sanitizeText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeList(val: unknown, maxItems = 25): string[] {
  const arr = Array.isArray(val)
    ? val.map((x) => String(x).trim())
    : typeof val === 'string'
      ? val.split(/[,\n]+/).map((x) => x.trim())
      : [];
  return arr.filter(Boolean).slice(0, maxItems);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 200;
}

function createSession(user: { id: number; role: 'student' | 'admin'; email: string; fullName: string }): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  });
  return token;
}

interface AuthedRequest extends Request {
  sessionUser?: SessionRecord;
  sessionToken?: string;
}

function extractSession(req: AuthedRequest): SessionRecord | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  req.sessionToken = token;
  req.sessionUser = session;
  return session;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = extractSession(req);
  if (!session) {
    res.status(401).json({ error: 'Please sign in to access this resource.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = extractSession(req);
  if (!session || session.role !== 'admin') {
    res.status(403).json({ error: 'Administrator authorization is required.' });
    return;
  }
  next();
}

async function bootstrapData(): Promise<void> {
  const pgStatus = await initPgAdapter();
  if (pgStatus.connected) {
    try {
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
        careers = pgCareers;
        loadedAny = true;
      }
      if (pgCourses) {
        courses = pgCourses;
        loadedAny = true;
      }
      if (pgColleges) {
        colleges = pgColleges;
        loadedAny = true;
      }
      if (pgScholarships) {
        scholarships = pgScholarships;
        loadedAny = true;
      }
      if (pgOpportunities) {
        opportunities = pgOpportunities;
        loadedAny = true;
      }
      if (loadedAny) {
        dataSource = 'postgresql';
      }
    } catch {
      dataSource = 'preview';
    }
  }
}

function loadFlaskFiles(): FlaskFileEntry[] {
  const baseDir = path.resolve(process.cwd(), 'career_guidance_portal');
  const manifest: Array<{
    rel: string;
    language: FlaskFileEntry['language'];
    stage: FlaskFileEntry['stage'];
    summary: string;
  }> = [
    {
      rel: 'README.md',
      language: 'markdown',
      stage: 'Stage 1: Setup & Core',
      summary: 'Architecture guide, MacBook setup commands, honest stage tracker, and testing steps.',
    },
    {
      rel: 'requirements.txt',
      language: 'text',
      stage: 'Stage 1: Setup & Core',
      summary: 'Pinned Python dependencies for Flask, Aiven PostgreSQL, and Scikit-learn.',
    },
    {
      rel: '.env.example',
      language: 'dotenv',
      stage: 'Stage 2: Database & Auth',
      summary: 'Environment variable placeholders (never commit real passwords).',
    },
    {
      rel: 'config.py',
      language: 'python',
      stage: 'Stage 1: Setup & Core',
      summary: 'Centralized Flask configuration reading DATABASE_URL and SECRET_KEY from environment.',
    },
    {
      rel: 'db.py',
      language: 'python',
      stage: 'Stage 2: Database & Auth',
      summary: 'Aiven PostgreSQL connection helper with SSL and parameterized query utilities.',
    },
    {
      rel: 'ml/recommendation.py',
      language: 'python',
      stage: 'Stage 3: ML Engine',
      summary: 'Working Scikit-learn TfidfVectorizer + cosine_similarity engine with Google Colab snippet.',
    },
    {
      rel: 'app.py',
      language: 'python',
      stage: 'Stage 2: Database & Auth',
      summary: 'Modular Flask server with home, auth, profile, assessment, recommendations, and admin routes.',
    },
    {
      rel: 'templates/base.html',
      language: 'html',
      stage: 'Stage 1: Setup & Core',
      summary: 'Bootstrap 5 master layout with navy/purple navbar, flash alerts, and responsive footer.',
    },
    {
      rel: 'templates/index.html',
      language: 'html',
      stage: 'Stage 1: Setup & Core',
      summary: 'Complete Home Page template with hero, categories, featured courses, and scholarships.',
    },
    {
      rel: 'templates/login.html',
      language: 'html',
      stage: 'Stage 2: Database & Auth',
      summary: 'Bootstrap 5 student login form with client and server validation.',
    },
    {
      rel: 'templates/register.html',
      language: 'html',
      stage: 'Stage 2: Database & Auth',
      summary: 'Student registration template with hashed password handling on backend.',
    },
    {
      rel: 'static/css/style.css',
      language: 'css',
      stage: 'Stage 1: Setup & Core',
      summary: 'Custom navy blue and royal indigo theme rules layered cleanly over Bootstrap 5.',
    },
    {
      rel: 'static/js/script.js',
      language: 'javascript',
      stage: 'Stage 1: Setup & Core',
      summary: 'Client-side validation and interactive college comparison helpers.',
    },
  ];

  const entries: FlaskFileEntry[] = [];
  for (const item of manifest) {
    const resolved = path.resolve(baseDir, item.rel);
    if (!resolved.startsWith(baseDir + path.sep)) continue;
    if (fs.existsSync(resolved)) {
      entries.push({
        path: `career_guidance_portal/${item.rel}`,
        language: item.language,
        stage: item.stage,
        summary: item.summary,
        content: fs.readFileSync(resolved, 'utf-8'),
      });
    }
  }
  return entries;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public metadata & honest data-source status
app.get('/api/meta', (_req, res) => {
  const pg = getPgStatus();
  res.json({
    dataSource,
    pg,
    portalInfo,
    counts: {
      careers: careers.length,
      courses: courses.length,
      colleges: colleges.length,
      scholarships: scholarships.length,
      opportunities: opportunities.length,
      students: usersById.size,
    },
    adminSetup: {
      envConfigured: isAdminPasscodeConfigured(),
      claimed: Boolean(claimedAdminHash),
    },
  });
});

// Public catalog endpoints
app.get('/api/careers', (_req, res) => {
  res.json({ items: careers, dataSource });
});

app.get('/api/careers/:id', (req, res) => {
  const id = Number(req.params.id);
  const career = careers.find((c) => c.id === id);
  if (!career) {
    res.status(404).json({ error: 'Career not found.' });
    return;
  }
  const relatedCourses = courses.filter(
    (course) =>
      course.relatedCareerIds.includes(id) ||
      course.relatedCareerTitles.some(
        (t) => t.toLowerCase() === career.title.toLowerCase(),
      ),
  );
  res.json({ career, relatedCourses, dataSource });
});

app.get('/api/courses', (_req, res) => {
  res.json({ items: courses, dataSource });
});

app.get('/api/colleges', (_req, res) => {
  res.json({ items: colleges, dataSource });
});

app.get('/api/scholarships', (_req, res) => {
  res.json({ items: scholarships, dataSource });
});

app.get('/api/opportunities', (_req, res) => {
  res.json({ items: opportunities, dataSource });
});

// Companion Flask codebase viewer API
app.get('/api/flask-files', (_req, res) => {
  res.json({ files: loadFlaskFiles() });
});

// Public or signed-in TF-IDF + Cosine Similarity Recommendation API
app.post('/api/recommendations', (req: AuthedRequest, res: Response) => {
  const body = req.body as Partial<AssessmentInput> | undefined;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Assessment input payload is required.' });
    return;
  }

  const parts = [
    sanitizeList(body.technicalInterests, 15).join(' '),
    sanitizeList(body.creativeInterests, 15).join(' '),
    sanitizeText(body.problemSolvingStyle, 200),
    sanitizeList(body.preferredSubjects, 15).join(' '),
    sanitizeText(body.skills, 600),
    sanitizeText(body.qualification, 300),
    sanitizeText(body.preferredField, 200),
    sanitizeText(body.freeTextGoals, 500),
  ]
    .filter(Boolean)
    .join(' ');

  if (parts.trim().length < 3) {
    res.status(400).json({
      error: 'Please enter at least a few skills, interests, or subjects to run TF-IDF similarity.',
    });
    return;
  }

  const output = recommendCareers(parts, careers, 8);
  const nowIso = new Date().toISOString();
  const stampedResults = output.results.map((r) => ({ ...r, createdAt: nowIso }));

  // Persist recommendations history in session user's record if signed in
  const session = extractSession(req);
  if (session && session.role === 'student') {
    recommendationsHistoryByUserId.set(session.userId, stampedResults);
  }

  res.json({
    ...output,
    results: stampedResults,
    queryPreview: parts.slice(0, 420),
    savedToAccount: Boolean(session && session.role === 'student'),
  });
});

// Student Authentication (Registration, Login, Logout, Me)
app.post('/api/auth/register', (req, res) => {
  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 200).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const educationLevel = sanitizeText(req.body?.educationLevel, 80) || 'Undergraduate';
  const academicStream = sanitizeText(req.body?.academicStream, 120);

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (usersByEmail.has(email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = nextUserId++;
  const createdAt = new Date().toISOString();
  const user: StoredUser = {
    id,
    fullName,
    email,
    passwordHash: hashPassword(password),
    role: 'student',
    createdAt,
  };
  usersByEmail.set(email, user);
  usersById.set(id, user);
  profilesByUserId.set(id, {
    studentId: id,
    fullName,
    email,
    educationLevel,
    qualification: '',
    academicStream,
    skills: '',
    interests: '',
    preferredField: '',
    preferredLocation: '',
    updatedAt: createdAt,
  });
  savedCareersByUserId.set(id, new Set());
  exploredCoursesByUserId.set(id, []);

  const token = createSession({ id, role: 'student', email, fullName });
  res.status(201).json({
    token,
    user: { id, fullName, email, role: 'student', createdAt },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = sanitizeText(req.body?.email, 200).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Please provide both your email and password.' });
    return;
  }

  const user = usersByEmail.get(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = createSession({
    id: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
  });

  res.json({
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
  const session = extractSession(req);
  if (session && req.sessionToken) {
    sessions.delete(req.sessionToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  const session = req.sessionUser!;
  res.json({
    user: {
      id: session.userId,
      fullName: session.fullName,
      email: session.email,
      role: session.role,
    },
  });
});

// Student Profile & Saved Items
app.get('/api/student/dashboard', requireAuth, (req: AuthedRequest, res: Response) => {
  const session = req.sessionUser!;
  const profile = profilesByUserId.get(session.userId) ?? {
    studentId: session.userId,
    fullName: session.fullName,
    email: session.email,
    educationLevel: 'Undergraduate',
    qualification: '',
    academicStream: '',
    skills: '',
    interests: '',
    preferredField: '',
    preferredLocation: '',
    updatedAt: new Date().toISOString(),
  };

  const savedIds = Array.from(savedCareersByUserId.get(session.userId) ?? []);
  const savedCareers = careers.filter((c) => savedIds.includes(c.id));

  const exploredIds = exploredCoursesByUserId.get(session.userId) ?? [];
  const exploredCourses = exploredIds
    .map((id) => courses.find((c) => c.id === id))
    .filter((c): c is CourseItem => Boolean(c));

  const recommendations = recommendationsHistoryByUserId.get(session.userId) ?? [];

  res.json({
    profile,
    savedCareers,
    exploredCourses,
    recommendations,
    scholarships: scholarships.slice(0, 3),
    opportunities: opportunities.slice(0, 4),
  });
});

app.put('/api/student/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const session = req.sessionUser!;
  const existing = profilesByUserId.get(session.userId);
  const fullName = sanitizeText(req.body?.fullName, 120) || session.fullName;
  const updated: StudentProfile = {
    studentId: session.userId,
    fullName,
    email: session.email,
    educationLevel: sanitizeText(req.body?.educationLevel, 80) || existing?.educationLevel || 'Undergraduate',
    qualification: sanitizeText(req.body?.qualification, 200),
    academicStream: sanitizeText(req.body?.academicStream, 120),
    skills: sanitizeText(req.body?.skills, 500),
    interests: sanitizeText(req.body?.interests, 500),
    preferredField: sanitizeText(req.body?.preferredField, 160),
    preferredLocation: sanitizeText(req.body?.preferredLocation, 160),
    updatedAt: new Date().toISOString(),
  };
  profilesByUserId.set(session.userId, updated);
  const user = usersById.get(session.userId);
  if (user) {
    user.fullName = fullName;
  }
  session.fullName = fullName;
  res.json({ profile: updated });
});

app.post('/api/student/saved-careers/:careerId', requireAuth, (req: AuthedRequest, res: Response) => {
  const session = req.sessionUser!;
  const careerId = Number(req.params.careerId);
  if (!careers.some((c) => c.id === careerId)) {
    res.status(404).json({ error: 'Career not found.' });
    return;
  }
  let set = savedCareersByUserId.get(session.userId);
  if (!set) {
    set = new Set();
    savedCareersByUserId.set(session.userId, set);
  }
  if (set.has(careerId)) {
    set.delete(careerId);
  } else {
    set.add(careerId);
  }
  res.json({ savedCareerIds: Array.from(set), saved: set.has(careerId) });
});

app.post('/api/student/explored-courses/:courseId', requireAuth, (req: AuthedRequest, res: Response) => {
  const session = req.sessionUser!;
  const courseId = Number(req.params.courseId);
  if (!courses.some((c) => c.id === courseId)) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const current = exploredCoursesByUserId.get(session.userId) ?? [];
  const next = [courseId, ...current.filter((id) => id !== courseId)].slice(0, 8);
  exploredCoursesByUserId.set(session.userId, next);
  res.json({ exploredCourseIds: next });
});

// Admin Authentication (ENV passcode OR atomic one-time first-run setup)
app.get('/api/admin/status', (_req, res) => {
  res.json({
    envConfigured: isAdminPasscodeConfigured(),
    claimed: Boolean(claimedAdminHash),
  });
});

app.post('/api/admin/claim', (req, res) => {
  if (isAdminPasscodeConfigured()) {
    res.status(403).json({
      error: 'Admin passcode is already managed by server environment configuration.',
    });
    return;
  }
  if (claimedAdminHash) {
    res.status(409).json({
      error: 'Administrator account has already been claimed. Please sign in.',
    });
    return;
  }
  const email = sanitizeText(req.body?.email, 200).toLowerCase() || 'admin@portal.local';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid admin email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
    return;
  }
  claimedAdminHash = hashPassword(password);
  claimedAdminEmail = email;
  const token = createSession({ id: 0, role: 'admin', email, fullName: 'Portal Administrator' });
  res.status(201).json({
    token,
    user: { id: 0, role: 'admin', email, fullName: 'Portal Administrator' },
  });
});

app.post('/api/admin/login', (req, res) => {
  const email = sanitizeText(req.body?.email, 200).toLowerCase() || 'admin@portal.local';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Please enter the administrator password or passcode.' });
    return;
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  let authorized = false;

  if (envPasscode) {
    // Configured environment passcode always overrides claimed fallback hash
    authorized = constantTimeEquals(password, envPasscode);
  } else if (claimedAdminHash) {
    authorized = verifyPassword(password, claimedAdminHash);
  } else {
    res.status(400).json({
      error: 'No admin passcode is configured yet. Complete first-run admin setup first.',
    });
    return;
  }

  if (!authorized) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const adminEmail = envPasscode ? email : claimedAdminEmail || email;
  const token = createSession({
    id: 0,
    role: 'admin',
    email: adminEmail,
    fullName: 'Portal Administrator',
  });
  res.json({
    token,
    user: { id: 0, role: 'admin', email: adminEmail, fullName: 'Portal Administrator' },
  });
});

// Protected Admin Management Routes
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const studentsList = Array.from(usersById.values()).map((u) => {
    const prof = profilesByUserId.get(u.id);
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      educationLevel: prof?.educationLevel ?? '',
      academicStream: prof?.academicStream ?? '',
      preferredField: prof?.preferredField ?? '',
      createdAt: u.createdAt,
    };
  });

  res.json({
    dataSource,
    pg: getPgStatus(),
    portalInfo,
    students: studentsList,
    careers,
    courses,
    colleges,
    scholarships,
    opportunities,
  });
});

app.put('/api/admin/portal-info', requireAdmin, (req, res) => {
  portalInfo = {
    bannerHeading: sanitizeText(req.body?.bannerHeading, 200) || portalInfo.bannerHeading,
    announcement: sanitizeText(req.body?.announcement, 300) || portalInfo.announcement,
  };
  res.json({ portalInfo });
});

// Admin Careers CRUD
app.post('/api/admin/careers', requireAdmin, (req, res) => {
  const title = sanitizeText(req.body?.title, 120);
  if (!title) {
    res.status(400).json({ error: 'Career title is required.' });
    return;
  }
  const item: CareerItem = {
    id: getNextId(careers),
    title,
    category: sanitizeText(req.body?.category, 80) || 'Engineering & Tech',
    overview: sanitizeText(req.body?.overview, 800),
    responsibilities: sanitizeList(req.body?.responsibilities),
    requiredSkills: sanitizeList(req.body?.requiredSkills),
    qualifications: sanitizeText(req.body?.qualifications, 400),
    keywords: sanitizeText(req.body?.keywords, 500) || title.toLowerCase(),
    opportunities: sanitizeText(req.body?.opportunities, 400),
    futureScope: sanitizeText(req.body?.futureScope, 400),
    avgSalaryRange: sanitizeText(req.body?.avgSalaryRange, 100) || 'Varies',
    demandOutlook: sanitizeText(req.body?.demandOutlook, 60) || 'Growing',
    isSample: dataSource === 'preview',
  };
  careers = [item, ...careers];
  res.status(201).json({ item });
});

app.put('/api/admin/careers/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const idx = careers.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Career not found.' });
    return;
  }
  const existing = careers[idx];
  const updated: CareerItem = {
    ...existing,
    title: sanitizeText(req.body?.title, 120) || existing.title,
    category: sanitizeText(req.body?.category, 80) || existing.category,
    overview: sanitizeText(req.body?.overview, 800) || existing.overview,
    responsibilities: req.body?.responsibilities
      ? sanitizeList(req.body.responsibilities)
      : existing.responsibilities,
    requiredSkills: req.body?.requiredSkills
      ? sanitizeList(req.body.requiredSkills)
      : existing.requiredSkills,
    qualifications: sanitizeText(req.body?.qualifications, 400) || existing.qualifications,
    keywords: sanitizeText(req.body?.keywords, 500) || existing.keywords,
    opportunities: sanitizeText(req.body?.opportunities, 400) || existing.opportunities,
    futureScope: sanitizeText(req.body?.futureScope, 400) || existing.futureScope,
    avgSalaryRange: sanitizeText(req.body?.avgSalaryRange, 100) || existing.avgSalaryRange,
    demandOutlook: sanitizeText(req.body?.demandOutlook, 60) || existing.demandOutlook,
  };
  careers[idx] = updated;
  res.json({ item: updated });
});

app.delete('/api/admin/careers/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  careers = careers.filter((c) => c.id !== id);
  res.json({ ok: true });
});

// Admin Courses CRUD
app.post('/api/admin/courses', requireAdmin, (req, res) => {
  const title = sanitizeText(req.body?.title, 160);
  if (!title) {
    res.status(400).json({ error: 'Course title is required.' });
    return;
  }
  const item: CourseItem = {
    id: getNextId(courses),
    title,
    provider: sanitizeText(req.body?.provider, 140) || 'Higher Education Program',
    category: sanitizeText(req.body?.category, 80) || 'Certification Course',
    duration: sanitizeText(req.body?.duration, 60) || '8 Weeks',
    level: sanitizeText(req.body?.level, 60) || 'Undergraduate',
    eligibility: sanitizeText(req.body?.eligibility, 300),
    description: sanitizeText(req.body?.description, 700),
    relatedCareerIds: [],
    relatedCareerTitles: sanitizeList(req.body?.relatedCareerTitles),
    isSample: dataSource === 'preview',
  };
  courses = [item, ...courses];
  res.status(201).json({ item });
});

app.delete('/api/admin/courses/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  courses = courses.filter((c) => c.id !== id);
  res.json({ ok: true });
});

// Admin Colleges CRUD
app.post('/api/admin/colleges', requireAdmin, (req, res) => {
  const name = sanitizeText(req.body?.name, 160);
  if (!name) {
    res.status(400).json({ error: 'College name is required.' });
    return;
  }
  const rawType = sanitizeText(req.body?.type, 40);
  const type: CollegeItem['type'] =
    rawType === 'Government' ||
    rawType === 'Autonomous' ||
    rawType === 'Deemed University' ||
    rawType === 'Private'
      ? rawType
      : 'Private';
  const item: CollegeItem = {
    id: getNextId(colleges),
    name,
    location: sanitizeText(req.body?.location, 120) || 'India',
    state: sanitizeText(req.body?.state, 80),
    type,
    availableCourses: sanitizeList(req.body?.availableCourses),
    annualFeeRange: sanitizeText(req.body?.annualFeeRange, 80) || 'Check official website',
    entranceExam: sanitizeText(req.body?.entranceExam, 100) || 'Entrance exam',
    websiteUrl: safeHttpUrl(req.body?.websiteUrl),
    highlights: sanitizeText(req.body?.highlights, 400),
    isSample: dataSource === 'preview',
  };
  colleges = [item, ...colleges];
  res.status(201).json({ item });
});

app.delete('/api/admin/colleges/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  colleges = colleges.filter((c) => c.id !== id);
  res.json({ ok: true });
});

// Admin Scholarships CRUD
app.post('/api/admin/scholarships', requireAdmin, (req, res) => {
  const name = sanitizeText(req.body?.name, 160);
  if (!name) {
    res.status(400).json({ error: 'Scholarship name is required.' });
    return;
  }
  const item: ScholarshipItem = {
    id: getNextId(scholarships),
    name,
    provider: sanitizeText(req.body?.provider, 140) || 'Provider',
    eligibility: sanitizeText(req.body?.eligibility, 400),
    amount: sanitizeText(req.body?.amount, 100) || 'Varies',
    deadline: sanitizeText(req.body?.deadline, 80) || 'Check portal',
    applicationUrl: safeHttpUrl(req.body?.applicationUrl),
    category: sanitizeText(req.body?.category, 60) || 'Merit Award',
    verificationStatus:
      req.body?.verificationStatus === 'Official Portal Reference'
        ? 'Official Portal Reference'
        : 'Sample Listing',
  };
  scholarships = [item, ...scholarships];
  res.status(201).json({ item });
});

app.delete('/api/admin/scholarships/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  scholarships = scholarships.filter((s) => s.id !== id);
  res.json({ ok: true });
});

// Admin Opportunities CRUD
app.post('/api/admin/opportunities', requireAdmin, (req, res) => {
  const title = sanitizeText(req.body?.title, 160);
  if (!title) {
    res.status(400).json({ error: 'Role title is required.' });
    return;
  }
  const item: OpportunityItem = {
    id: getNextId(opportunities),
    title,
    company: sanitizeText(req.body?.company, 140) || 'Company (Sample)',
    location: sanitizeText(req.body?.location, 100) || 'Hybrid',
    type: req.body?.type === 'Job' ? 'Job' : 'Internship',
    requiredSkills: sanitizeList(req.body?.requiredSkills),
    eligibility: sanitizeText(req.body?.eligibility, 300),
    stipendOrSalary: sanitizeText(req.body?.stipendOrSalary, 100) || 'Varies',
    deadline: sanitizeText(req.body?.deadline, 80) || 'Open',
    applicationUrl: safeHttpUrl(req.body?.applicationUrl),
    verificationStatus: 'Sample Listing',
  };
  opportunities = [item, ...opportunities];
  res.status(201).json({ item });
});

app.delete('/api/admin/opportunities/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  opportunities = opportunities.filter((o) => o.id !== id);
  res.json({ ok: true });
});

async function startServer(): Promise<void> {
  await bootstrapData();

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerPath Portal running on http://0.0.0.0:${PORT} (source: ${dataSource})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
