import { useState } from 'react';
import { ArrowLeft, Bookmark, ExternalLink, Search } from 'lucide-react';
import { safeExternalHref } from '../lib/api.ts';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
} from '../../shared/types.ts';

/* ---------------- CAREERS LIST ---------------- */
export function CareersListView({
  careers,
  savedCareerIds,
  onSelectCareer,
  onToggleSave,
}: {
  careers: CareerItem[];
  savedCareerIds: number[];
  onSelectCareer: (id: number) => void;
  onToggleSave: (id: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(careers.map((c) => c.category)))];
  const filtered = careers.filter((c) => {
    const matchCat = category === 'All' || c.category === category;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.overview.toLowerCase().includes(q) ||
      c.requiredSkills.some((s) => s.toLowerCase().includes(q));
    return matchCat && matchQuery;
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#4F46E5] mb-2">Career Exploration</p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Career Directory
        </h1>
        <p className="text-sm text-slate-600 max-w-[60ch]">
          Review responsibilities, required skills, educational pathways, and long-term scope for each engineering and technology track.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-white text-[#0F1F4B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1F4B]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search career or skill..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          No careers match your current filter. Try clearing your search query.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((career) => {
            const isSaved = savedCareerIds.includes(career.id);
            return (
              <article
                key={career.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs text-slate-500 mb-2">
                    {career.category}
                    <span className="mx-2" aria-hidden="true">·</span>
                    {career.demandOutlook}
                  </p>
                  <h2 className="text-xl font-semibold text-[#0F1F4B] mb-2">{career.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{career.overview}</p>
                  <p className="text-xs text-slate-500 mb-5">
                    Key skills: {career.requiredSkills.slice(0, 5).join(', ')}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectCareer(career.id)}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer"
                  >
                    Open Career Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(career.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0F1F4B] cursor-pointer"
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#4F46E5] text-[#4F46E5]' : ''}`} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- CAREER DETAIL ---------------- */
export function CareerDetailView({
  career,
  relatedCourses,
  isSaved,
  onBack,
  onToggleSave,
  onExploreCourse,
}: {
  career: CareerItem;
  relatedCourses: CourseItem[];
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (id: number) => void;
  onExploreCourse: (courseId: number) => void;
}) {
  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F1F4B] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Careers
      </button>

      <div className="bg-white border border-slate-200 rounded-2xl p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6 mb-6">
          <div>
            <p className="text-xs text-slate-500 mb-2">
              {career.category}
              <span className="mx-2" aria-hidden="true">·</span>
              {career.demandOutlook}
              {career.isSample && (
                <>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>Sample profile</span>
                </>
              )}
            </p>
            <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
              {career.title}
            </h1>
            <p className="text-sm text-slate-600 tabular-nums">{career.avgSalaryRange}</p>
          </div>
          <button
            type="button"
            onClick={() => onToggleSave(career.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isSaved
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#0F1F4B] border-slate-300 hover:border-[#4F46E5]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-white' : ''}`} />
            {isSaved ? 'Saved to Dashboard' : 'Save Career'}
          </button>
        </div>

        <div className="space-y-8 text-sm text-slate-700 leading-relaxed">
          <section>
            <h2 className="text-base font-semibold text-[#0F1F4B] mb-2">Career Overview</h2>
            <p className="text-slate-600">{career.overview}</p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-3">Core Responsibilities</h2>
              <ul className="space-y-2 list-disc list-inside text-slate-600">
                {career.responsibilities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-3">Required Skills</h2>
              <p className="text-slate-600 mb-5">{career.requiredSkills.join(' · ')}</p>
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-2">Educational Qualifications</h2>
              <p className="text-slate-600">{career.qualifications}</p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-2">Career Opportunities</h2>
              <p className="text-slate-600">{career.opportunities}</p>
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-2">Future Scope</h2>
              <p className="text-slate-600">{career.futureScope}</p>
            </div>
          </section>

          {relatedCourses.length > 0 && (
            <section className="pt-6 border-t border-slate-100">
              <h2 className="text-base font-semibold text-[#0F1F4B] mb-4">Relevant Courses</h2>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {relatedCourses.map((course) => (
                  <div
                    key={course.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F6F8FC]/60"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F1F4B]">{course.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {course.duration}
                        <span className="mx-2" aria-hidden="true">·</span>
                        {course.level}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onExploreCourse(course.id)}
                      className="text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer whitespace-nowrap"
                    >
                      Mark explored
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- COURSES ---------------- */
export function CoursesView({
  courses,
  onExploreCourse,
}: {
  courses: CourseItem[];
  onExploreCourse: (courseId: number) => void;
}) {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('All');

  const levels = ['All', ...Array.from(new Set(courses.map((c) => c.level)))];
  const filtered = courses.filter((c) => {
    const matchLevel = level === 'All' || c.level === level;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.relatedCareerTitles.some((t) => t.toLowerCase().includes(q));
    return matchLevel && matchQ;
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#4F46E5] mb-2">Course Exploration</p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Degrees &amp; Skill Programs
        </h1>
        <p className="text-sm text-slate-600 max-w-[60ch]">
          Inspect course duration, eligibility, and direct alignment with engineering and analytics careers.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {levels.map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                level === lv ? 'bg-white text-[#0F1F4B] shadow-sm' : 'text-slate-600'
              }`}
            >
              {lv}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search course or career..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((course) => (
          <div
            key={course.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500 mb-2">
                {course.category}
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="tabular-nums">{course.duration}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                {course.level}
              </p>
              <h2 className="text-lg font-semibold text-[#0F1F4B] mb-2">{course.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">{course.description}</p>
              <p className="text-xs text-slate-600 mb-2">
                <strong className="text-[#0F1F4B]">Eligibility:</strong> {course.eligibility}
              </p>
              <p className="text-xs text-slate-500">
                <strong className="text-[#0F1F4B]">Related careers:</strong>{' '}
                {course.relatedCareerTitles.join(', ')}
              </p>
            </div>
            <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">{course.provider}</span>
              <button
                type="button"
                onClick={() => onExploreCourse(course.id)}
                className="text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer whitespace-nowrap"
              >
                Save to explored
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- COLLEGES + COMPARISON ---------------- */
export function CollegesView({ colleges }: { colleges: CollegeItem[] }) {
  const [selectedIds, setSelectedIds] = useState<number[]>(
    colleges.slice(0, 2).map((c) => c.id),
  );
  const [typeFilter, setTypeFilter] = useState('All');

  const toggleCompare = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const types = ['All', 'Government', 'Autonomous', 'Deemed University', 'Private'];
  const filtered = colleges.filter((c) => typeFilter === 'All' || c.type === typeFilter);
  const compared = colleges.filter((c) => selectedIds.includes(c.id));

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <p className="text-xs font-medium text-[#4F46E5] mb-2">College Exploration</p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Colleges &amp; Side-by-Side Comparison
        </h1>
        <p className="text-sm text-slate-600 max-w-[65ch]">
          Select up to 3 institutions below to compare locations, college type, available courses, entrance exams, and approximate annual fees. Always verify current fee schedules on the official website.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-fit max-w-full">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              typeFilter === t ? 'bg-white text-[#0F1F4B] shadow-sm' : 'text-slate-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((college) => {
          const isSelected = selectedIds.includes(college.id);
          const href = safeExternalHref(college.websiteUrl);
          return (
            <div
              key={college.id}
              className={`bg-white border rounded-xl p-6 flex flex-col justify-between transition-colors ${
                isSelected ? 'border-[#4F46E5]' : 'border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs text-slate-500 mb-2">
                  {college.type}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {college.location}
                </p>
                <h2 className="text-lg font-semibold text-[#0F1F4B] mb-2">{college.name}</h2>
                <p className="text-xs text-slate-600 leading-relaxed mb-3">{college.highlights}</p>
                <p className="text-xs text-slate-600 mb-1.5">
                  <strong className="text-[#0F1F4B]">Courses:</strong> {college.availableCourses.join(', ')}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {college.entranceExam}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {college.annualFeeRange}
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 mt-5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => toggleCompare(college.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-slate-100 text-[#0F1F4B] hover:bg-slate-200'
                  }`}
                >
                  {isSelected ? 'Selected to Compare' : 'Compare'}
                </button>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:text-[#0F1F4B]"
                  >
                    Website
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix */}
      {compared.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#0F1F4B]">
              College Comparison ({compared.length}/3)
            </h2>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-medium text-slate-500 hover:text-[#0F1F4B] cursor-pointer"
            >
              Clear selection
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#F6F8FC] border-b border-slate-200">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-600 w-44">Criteria</th>
                  {compared.map((c) => (
                    <th key={c.id} className="px-6 py-3 text-xs font-semibold text-[#0F1F4B] min-w-[200px]">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                <tr>
                  <td className="px-6 py-3 font-medium text-slate-500">Location</td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-6 py-3">{c.location}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3 font-medium text-slate-500">College Type</td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-6 py-3">{c.type}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3 font-medium text-slate-500">Entrance Exam</td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-6 py-3">{c.entranceExam}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3 font-medium text-slate-500">Fee Band (approx.)</td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-6 py-3 tabular-nums">{c.annualFeeRange}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3 font-medium text-slate-500">Available Courses</td>
                  {compared.map((c) => (
                    <td key={c.id} className="px-6 py-3">{c.availableCourses.join(', ')}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* ---------------- SCHOLARSHIPS ---------------- */
export function ScholarshipsView({ scholarships }: { scholarships: ScholarshipItem[] }) {
  const [query, setQuery] = useState('');
  const filtered = scholarships.filter((s) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.provider.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#4F46E5] mb-2">Financial Aid &amp; Grants</p>
          <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
            Scholarships
          </h1>
          <p className="text-sm text-slate-600 max-w-[62ch]">
            Official government portal references are explicitly separated from illustrative sample scholarship listings. Always confirm current deadlines directly with providers.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scholarships..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((item) => {
          const href = safeExternalHref(item.applicationUrl);
          return (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="text-xs text-slate-500 mb-1.5">
                    {item.category}
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span
                      className={
                        item.verificationStatus === 'Official Portal Reference'
                          ? 'text-emerald-700 font-medium'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {item.verificationStatus}
                    </span>
                  </p>
                  <h2 className="text-lg font-semibold text-[#0F1F4B] mb-1">{item.name}</h2>
                  <p className="text-xs text-slate-500 mb-3">{item.provider}</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.eligibility}</p>
                </div>
                <div className="md:text-right shrink-0 space-y-2">
                  <p className="text-sm font-semibold text-[#0F1F4B] tabular-nums">{item.amount}</p>
                  <p className="text-xs text-slate-500 tabular-nums">Deadline: {item.deadline}</p>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B]"
                    >
                      {item.verificationStatus === 'Official Portal Reference'
                        ? 'Visit official portal'
                        : 'Sample link'}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- OPPORTUNITIES ---------------- */
export function OpportunitiesView({ opportunities }: { opportunities: OpportunityItem[] }) {
  const [type, setType] = useState<'All' | 'Job' | 'Internship'>('All');
  const [query, setQuery] = useState('');

  const filtered = opportunities.filter((o) => {
    const matchType = type === 'All' || o.type === type;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      o.title.toLowerCase().includes(q) ||
      o.company.toLowerCase().includes(q) ||
      o.requiredSkills.some((s) => s.toLowerCase().includes(q));
    return matchType && matchQ;
  });

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#4F46E5] mb-2">Jobs &amp; Internships</p>
        <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight mb-2">
          Opportunities Board
        </h1>
        <p className="text-sm text-slate-600 max-w-[65ch]">
          Every entry clearly distinguishes demonstration sample listings from verified external opportunities. No fictional listings are presented as live verified openings.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(['All', 'Job', 'Internship'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setType(tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                type === tab ? 'bg-white text-[#0F1F4B] shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab === 'All' ? 'All Listings' : `${tab}s`}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search role or skill..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((item) => {
          const href = safeExternalHref(item.applicationUrl);
          return (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-slate-500 mb-2">
                  {item.type}
                  <span className="mx-2" aria-hidden="true">·</span>
                  {item.location}
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span
                    className={
                      item.verificationStatus === 'Verified External'
                        ? 'text-emerald-700 font-medium'
                        : 'text-amber-700 font-medium'
                    }
                  >
                    {item.verificationStatus}
                  </span>
                </p>
                <h2 className="text-lg font-semibold text-[#0F1F4B] mb-0.5">{item.title}</h2>
                <p className="text-xs text-slate-500 mb-3">{item.company}</p>
                <p className="text-xs text-slate-600 mb-2">
                  <strong className="text-[#0F1F4B]">Required skills:</strong>{' '}
                  {item.requiredSkills.join(', ')}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{item.eligibility}</p>
              </div>
              <div className="flex items-center justify-between pt-4 mt-5 border-t border-slate-100">
                <div className="text-xs text-slate-600 tabular-nums">
                  <span className="font-semibold text-[#0F1F4B]">{item.stipendOrSalary}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  Due {item.deadline}
                </div>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] whitespace-nowrap"
                  >
                    Apply link
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
