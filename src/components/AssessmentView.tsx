import { useState, type FormEvent } from 'react';
import { ArrowRight, Bookmark, Check, RotateCcw } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type { RecommendationResult } from '../../shared/types.ts';

interface AssessmentViewProps {
  token: string | null;
  savedCareerIds: number[];
  onToggleSaveCareer: (careerId: number) => void;
  onSelectCareer: (careerId: number) => void;
}

const TECHNICAL_OPTIONS = [
  'Python',
  'Web Development',
  'Data Analysis',
  'Machine Learning',
  'Databases & SQL',
  'Cybersecurity',
  'Cloud & DevOps',
  'Embedded / IoT',
  'Robotics',
  'Networking',
];

const CREATIVE_OPTIONS = [
  'UI/UX Design',
  'Wireframing & Prototyping',
  'Visual Typography',
  'Storytelling with Data',
  'Product Strategy',
  'Research Interviews',
  'Hardware Sketching',
  'Technical Writing',
];

const SUBJECT_OPTIONS = [
  'Mathematics & Statistics',
  'Algorithms & Data Structures',
  'Database Management (DBMS)',
  'Operating Systems',
  'Computer Networks',
  'Digital Electronics',
  'Economics & Management',
  'Human-Computer Interaction',
  'Physics & Mechanics',
];

interface RecommendationResponse {
  results: RecommendationResult[];
  vocabularySize: number;
  studentTokenCount: number;
  corpusSize: number;
  methodology: string;
  queryPreview: string;
  savedToAccount: boolean;
}

export function AssessmentView({
  token,
  savedCareerIds,
  onToggleSaveCareer,
  onSelectCareer,
}: AssessmentViewProps) {
  const [technicalInterests, setTechnicalInterests] = useState<string[]>(['Python', 'Data Analysis']);
  const [creativeInterests, setCreativeInterests] = useState<string[]>(['Storytelling with Data']);
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>(['Mathematics & Statistics', 'Database Management (DBMS)']);
  const [problemSolvingStyle, setProblemSolvingStyle] = useState('Analytical problem solving with data, models, and measurable experiments');
  const [skills, setSkills] = useState('Python, SQL, Pandas, Statistics, Scikit-learn');
  const [qualification, setQualification] = useState('B.Tech Computer Science & Engineering');
  const [preferredField, setPreferredField] = useState('Data & AI');
  const [freeTextGoals, setFreeTextGoals] = useState('Interested in building practical machine learning recommendation systems and working with PostgreSQL.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [response, setResponse] = useState<RecommendationResponse | null>(null);

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<RecommendationResponse>('/api/recommendations', {
        method: 'POST',
        token,
        body: JSON.stringify({
          technicalInterests,
          creativeInterests,
          problemSolvingStyle,
          preferredSubjects,
          skills,
          qualification,
          preferredField,
          freeTextGoals,
        }),
      });
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setTechnicalInterests([]);
    setCreativeInterests([]);
    setPreferredSubjects([]);
    setSkills('');
    setQualification('');
    setPreferredField('');
    setFreeTextGoals('');
    setResponse(null);
    setError('');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-medium text-[#4F46E5] mb-2">Career Assessment &amp; Recommender</p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Find career matches using TF-IDF &amp; Cosine Similarity
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Combine your interests, skills, subjects, and educational background into a single profile query. The backend vectorizes both your query and each career profile using TF-IDF text representation, then ranks careers by angular Cosine Similarity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Questionnaire Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div>
            <label className="block text-sm font-semibold text-[#0F1F4B] mb-2.5">
              1. Technical Interests
            </label>
            <div className="flex flex-wrap gap-2">
              {TECHNICAL_OPTIONS.map((opt) => {
                const active = technicalInterests.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleItem(technicalInterests, opt, setTechnicalInterests)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0F1F4B] text-white border-[#0F1F4B]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#4F46E5]/60'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#0F1F4B] mb-2.5">
              2. Creative &amp; Product Interests
            </label>
            <div className="flex flex-wrap gap-2">
              {CREATIVE_OPTIONS.map((opt) => {
                const active = creativeInterests.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleItem(creativeInterests, opt, setCreativeInterests)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#4F46E5]/60'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#0F1F4B] mb-2.5">
              3. Preferred Academic Subjects
            </label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((opt) => {
                const active = preferredSubjects.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleItem(preferredSubjects, opt, setPreferredSubjects)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0F1F4B] text-white border-[#0F1F4B]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#4F46E5]/60'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="assess-style" className="block text-sm font-semibold text-[#0F1F4B] mb-1.5">
              4. Problem-Solving Approach
            </label>
            <select
              id="assess-style"
              value={problemSolvingStyle}
              onChange={(e) => setProblemSolvingStyle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            >
              <option>Analytical problem solving with data, models, and measurable experiments</option>
              <option>Building end-to-end software systems, APIs, and responsive web applications</option>
              <option>Defending infrastructure, auditing networks, and automating cloud reliability</option>
              <option>Designing clear human-centered interfaces through empathy and research</option>
              <option>Hands-on hardware debugging, electronics, sensors, and control systems</option>
              <option>Organizing teams, business metrics, strategy, and stakeholder communication</option>
            </select>
          </div>

          <div>
            <label htmlFor="assess-skills" className="block text-sm font-semibold text-[#0F1F4B] mb-1.5">
              5. Skills (comma-separated)
            </label>
            <input
              id="assess-skills"
              type="text"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="e.g., Python, Flask, SQL, HTML, CSS, Scikit-learn"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="assess-qual" className="block text-xs font-semibold text-[#0F1F4B] mb-1.5">
                Qualification
              </label>
              <input
                id="assess-qual"
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="B.Tech CSE"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="assess-field" className="block text-xs font-semibold text-[#0F1F4B] mb-1.5">
                Preferred field
              </label>
              <input
                id="assess-field"
                type="text"
                value={preferredField}
                onChange={(e) => setPreferredField(e.target.value)}
                placeholder="Data & AI"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="assess-goals" className="block text-sm font-semibold text-[#0F1F4B] mb-1.5">
              6. Career Preferences &amp; Goals
            </label>
            <textarea
              id="assess-goals"
              rows={3}
              value={freeTextGoals}
              onChange={(e) => setFreeTextGoals(e.target.value)}
              placeholder="Describe projects you enjoy or the kind of work you hope to do..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 resize-y"
            />
          </div>

          {error && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Computing vectors...' : 'Generate Recommendations'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset assessment form"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </form>

        {/* Right: Ranked Results */}
        <div className="lg:col-span-7 space-y-5">
          {!response ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <h2 className="text-lg font-semibold text-[#0F1F4B] mb-2">
                Ready to rank career vectors
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Adjust the assessment fields on the left and click <strong>Generate Recommendations</strong> to compute exact TF-IDF term weights and Cosine Similarity scores against every career document in the portal.
              </p>
              <div className="border-t border-slate-200 pt-5 space-y-2.5 text-xs text-slate-600">
                <p>
                  <strong className="text-[#0F1F4B]">TF-IDF Vectorization:</strong> Converts text into normalized numeric vectors using unigrams, bigrams, English stopword removal, and smooth IDF (<span className="font-mono">log((1 + N) / (1 + df)) + 1</span>).
                </p>
                <p>
                  <strong className="text-[#0F1F4B]">Cosine Similarity:</strong> Measures the dot product angle between the L2-normalized student vector and each career vector (0.0000 to 1.0000).
                </p>
                <p>
                  <strong className="text-[#0F1F4B]">Important distinction:</strong> This is content-based similarity matching, not a classification algorithm.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0F1F4B]">
                    Ranked Career Matches
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Corpus: {response.corpusSize} careers
                    <span className="mx-2" aria-hidden="true">·</span>
                    Vocabulary: {response.vocabularySize} terms
                    <span className="mx-2" aria-hidden="true">·</span>
                    Query tokens: {response.studentTokenCount}
                  </p>
                </div>
                {response.savedToAccount ? (
                  <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap">
                    <Check className="w-3.5 h-3.5" />
                    Saved to your dashboard
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Sign in to save results
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {response.results.map((item, idx) => {
                  const isSaved = savedCareerIds.includes(item.career.id);
                  return (
                    <div
                      key={item.career.id}
                      className="bg-white border border-slate-200 rounded-xl p-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                        <div>
                          <p className="text-xs text-slate-500 mb-1 tabular-nums">
                            Rank {idx + 1}
                            <span className="mx-2" aria-hidden="true">·</span>
                            {item.career.category}
                          </p>
                          <h3 className="text-xl font-semibold text-[#0F1F4B]">
                            {item.career.title}
                          </h3>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-lg font-semibold text-[#4F46E5] tabular-nums">
                            {item.similarityScore.toFixed(4)}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {item.matchPercentage.toFixed(1)}% cosine similarity
                          </p>
                        </div>
                      </div>

                      {/* Proportion bar */}
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mb-4">
                        <div
                          className="h-full bg-[#4F46E5] rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(2, item.matchPercentage * 1.4))}%` }}
                        />
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        {item.career.overview}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 border-t border-slate-100 pt-4 mb-4">
                        <div>
                          <p className="font-semibold text-[#0F1F4B] mb-1">Required skills</p>
                          <p className="text-slate-600 leading-relaxed">
                            {item.career.requiredSkills.join(' · ')}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F1F4B] mb-1">Required qualifications</p>
                          <p className="text-slate-600 leading-relaxed">
                            {item.career.qualifications}
                          </p>
                        </div>
                      </div>

                      <div className="bg-[#F6F8FC] rounded-lg p-3.5 text-xs text-slate-700 space-y-1.5 mb-4">
                        <p className="font-semibold text-[#0F1F4B]">Reasons for recommendation</p>
                        {item.reasons.map((reason, rIdx) => (
                          <p key={rIdx} className="text-slate-600">{reason}</p>
                        ))}
                        {item.matchedTerms.length > 0 && (
                          <p className="font-mono text-[11px] text-slate-500 pt-1">
                            Weighted term overlaps:{' '}
                            {item.matchedTerms
                              .map((t) => `${t.term} (${t.weight.toFixed(3)})`)
                              .join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectCareer(item.career.id)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] hover:bg-[#4F46E5] rounded-lg transition-colors cursor-pointer"
                        >
                          View Career Details
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSaveCareer(item.career.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:border-[#4F46E5] rounded-lg transition-colors cursor-pointer"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#4F46E5] text-[#4F46E5]' : ''}`} />
                          {isSaved ? 'Saved' : 'Save Career'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
