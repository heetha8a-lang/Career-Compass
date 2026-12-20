import type { CareerItem, RecommendationResult } from '../shared/types.ts';

/**
 * Exact content-based recommendation engine implementing:
 * 1. TF-IDF Vectorization (unigrams + bigrams, English stopword removal,
 *    smooth IDF = log((1 + N) / (1 + df)) + 1, L2 normalization)
 * 2. Cosine Similarity (dot product of L2-normalized vectors)
 *
 * NOTE: TF-IDF is a text representation technique and Cosine Similarity
 * measures the angular similarity between vectors. Neither is a classification algorithm.
 */

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
  'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
  'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
  'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours', 'yourself', 'yourselves', 'using', 'used', 'work', 'working',
  'strong', 'good', 'ability', 'role', 'roles', 'across', 'including', 'well', 'also',
  'such', 'build', 'building', 'help', 'helps', 'make', 'making', 'related',
]);

function normalizeToken(raw: string): string {
  const token = raw.toLowerCase().trim();
  if (token === 'c++' || token === 'cpp') return 'cplusplus';
  if (token === 'c#') return 'csharp';
  if (token === 'ui/ux' || token === 'ux/ui') return 'uiux';
  if (token === 'ai/ml') return 'aiml';
  if (token === 'node.js' || token === 'nodejs') return 'nodejs';
  if (token === 'next.js' || token === 'nextjs') return 'nextjs';
  if (token === 'scikit-learn' || token === 'sklearn') return 'scikitlearn';
  return token;
}

export function tokenize(text: string): string[] {
  if (!text) return [];
  const prepared = text
    .toLowerCase()
    .replace(/c\+\+/g, ' cplusplus ')
    .replace(/c#/g, ' csharp ')
    .replace(/ui\/ux|ux\/ui/g, ' ui ux uiux ')
    .replace(/ai\/ml/g, ' artificial intelligence machine learning ')
    .replace(/scikit-learn/g, ' scikitlearn scikit learn ')
    .replace(/node\.js/g, ' nodejs ')
    .replace(/next\.js/g, ' nextjs ')
    .replace(/pl\/sql/g, ' plsql sql ')
    .replace(/[^a-z0-9\s]/g, ' ');

  const rawTokens = prepared
    .split(/\s+/)
    .map(normalizeToken)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));

  const bigrams: string[] = [];
  for (let i = 0; i < rawTokens.length - 1; i++) {
    bigrams.push(`${rawTokens[i]} ${rawTokens[i + 1]}`);
  }
  return [...rawTokens, ...bigrams];
}

function buildCareerDocument(career: CareerItem): string {
  // Weight core descriptive fields cleanly by combining title, category, skills, qualifications, and keywords
  return [
    career.title,
    career.title,
    career.category,
    career.overview,
    career.requiredSkills.join(' '),
    career.requiredSkills.join(' '),
    career.qualifications,
    career.keywords,
    career.keywords,
    career.responsibilities.join(' '),
  ].join(' ');
}

function buildTfMap(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const tok of tokens) {
    counts.set(tok, (counts.get(tok) ?? 0) + 1);
  }
  return counts;
}

function l2Normalize(vec: Map<string, number>): Map<string, number> {
  let sumSq = 0;
  for (const val of vec.values()) {
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return new Map();
  const normalized = new Map<string, number>();
  for (const [term, val] of vec.entries()) {
    normalized.set(term, val / norm);
  }
  return normalized;
}

function prettifyTerm(term: string): string {
  if (term === 'cplusplus') return 'C++';
  if (term === 'csharp') return 'C#';
  if (term === 'uiux') return 'UI/UX';
  if (term === 'scikitlearn') return 'Scikit-learn';
  if (term === 'nodejs') return 'Node.js';
  if (term === 'nextjs') return 'Next.js';
  if (term === 'sql') return 'SQL';
  if (term === 'ml') return 'ML';
  if (term === 'ai') return 'AI';
  if (term === 'aws') return 'AWS';
  if (term === 'api') return 'API';
  if (term === 'apis') return 'APIs';
  if (term === 'nlp') return 'NLP';
  if (term === 'bi') return 'BI';
  if (term === 'etl') return 'ETL';
  if (term === 'pcb') return 'PCB';
  if (term === 'cad') return 'CAD';
  if (term === 'iot') return 'IoT';
  return term;
}

export function recommendCareers(
  studentQueryText: string,
  careers: CareerItem[],
  topN = 8,
): {
  results: RecommendationResult[];
  vocabularySize: number;
  studentTokenCount: number;
  corpusSize: number;
  methodology: string;
} {
  const validCareers = careers.filter((c) => c && c.title);
  const queryTokens = tokenize(studentQueryText);
  const docTokensList = validCareers.map((c) => tokenize(buildCareerDocument(c)));

  // Build Document Frequency across the corpus (N = number of careers, matching scikit-learn fit_transform on career corpus)
  const N = validCareers.length;
  const df = new Map<string, number>();
  for (const tokens of docTokensList) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  // Smooth IDF formula matching sklearn.feature_extraction.text.TfidfVectorizer(smooth_idf=True)
  const idf = new Map<string, number>();
  for (const [term, freq] of df.entries()) {
    idf.set(term, Math.log((1 + N) / (1 + freq)) + 1);
  }

  // Vectorize career documents
  const docVectors = docTokensList.map((tokens) => {
    const tf = buildTfMap(tokens);
    const tfidf = new Map<string, number>();
    for (const [term, count] of tf.entries()) {
      const weight = count * (idf.get(term) ?? 0);
      if (weight > 0) tfidf.set(term, weight);
    }
    return l2Normalize(tfidf);
  });

  // Transform student profile/assessment text using the same vocabulary and IDF weights
  const queryTf = buildTfMap(queryTokens);
  const queryTfidfRaw = new Map<string, number>();
  for (const [term, count] of queryTf.entries()) {
    if (idf.has(term)) {
      queryTfidfRaw.set(term, count * (idf.get(term) ?? 0));
    }
  }
  const queryVector = l2Normalize(queryTfidfRaw);

  const studentQueryLower = studentQueryText.toLowerCase();

  const scored: RecommendationResult[] = validCareers.map((career, idx) => {
    const docVec = docVectors[idx];
    let cosine = 0;
    const contributions: Array<{ term: string; weight: number }> = [];

    for (const [term, qWeight] of queryVector.entries()) {
      const dWeight = docVec.get(term);
      if (dWeight !== undefined) {
        const prod = qWeight * dWeight;
        cosine += prod;
        contributions.push({ term: prettifyTerm(term), weight: prod });
      }
    }

    contributions.sort((a, b) => b.weight - a.weight);

    // Deduplicate unigrams that already appear inside a stronger bigram match for cleaner display
    const selectedTerms: Array<{ term: string; weight: number }> = [];
    for (const item of contributions) {
      const lower = item.term.toLowerCase();
      const alreadyCovered = selectedTerms.some((existing) =>
        existing.term.toLowerCase().includes(lower),
      );
      if (!alreadyCovered || item.term.includes(' ')) {
        selectedTerms.push(item);
      }
      if (selectedTerms.length >= 6) break;
    }

    // Build transparent, factual reasons for recommendation
    const matchedSkills = career.requiredSkills.filter((skill) =>
      studentQueryLower.includes(skill.toLowerCase()),
    );
    const reasons: string[] = [];
    if (matchedSkills.length > 0) {
      reasons.push(
        `Shared skills detected: ${matchedSkills.slice(0, 4).join(', ')}.`,
      );
    }
    if (selectedTerms.length > 0) {
      const topLabels = selectedTerms.slice(0, 4).map((t) => t.term).join(', ');
      reasons.push(
        `Highest TF-IDF vector overlap on terms: ${topLabels}.`,
      );
    }
    if (
      career.category &&
      studentQueryLower.includes(career.category.toLowerCase().split(' ')[0])
    ) {
      reasons.push(`Aligns with your stated interest in ${career.category}.`);
    }
    if (reasons.length === 0) {
      reasons.push(
        cosine > 0
          ? 'Partial vocabulary overlap with career description and keywords.'
          : 'Low direct term overlap; add more specific skills or subjects to refine similarity.',
      );
    }

    const clamped = Math.max(0, Math.min(1, cosine));
    return {
      career,
      similarityScore: Number(clamped.toFixed(4)),
      matchPercentage: Number((clamped * 100).toFixed(1)),
      matchedTerms: selectedTerms.map((t) => ({
        term: t.term,
        weight: Number(t.weight.toFixed(4)),
      })),
      reasons,
    };
  });

  scored.sort((a, b) => b.similarityScore - a.similarityScore);

  return {
    results: scored.slice(0, topN),
    vocabularySize: df.size,
    studentTokenCount: queryTokens.length,
    corpusSize: N,
    methodology:
      'TF-IDF text vectorization (unigrams + bigrams, smooth IDF, L2 normalization) paired with Cosine Similarity dot product. Content-based similarity ranking — not a classification algorithm.',
  };
}
