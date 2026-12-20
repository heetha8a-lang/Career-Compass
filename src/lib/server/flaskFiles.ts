import fs from 'fs';
import path from 'path';
import type { FlaskFileEntry } from '../../../shared/types.ts';

export function loadFlaskFiles(): FlaskFileEntry[] {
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
