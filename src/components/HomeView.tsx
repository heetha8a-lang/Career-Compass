import { ArrowRight, ChevronRight } from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';
import type { CareerItem, CourseItem, ScholarshipItem } from '../../shared/types.ts';
import type { AppRoute } from './Navbar.tsx';

interface HomeViewProps {
  careers: CareerItem[];
  courses: CourseItem[];
  scholarships: ScholarshipItem[];
  counts: {
    careers: number;
    courses: number;
    colleges: number;
    scholarships: number;
    opportunities: number;
  };
  bannerHeading: string;
  dataSource: 'postgresql' | 'preview';
  onNavigate: (route: AppRoute) => void;
  onSelectCareer: (careerId: number) => void;
}

const CATEGORIES = [
  {
    index: '01',
    title: 'Data & AI',
    summary: 'Statistical modeling, NLP pipelines, forecasting, and applied machine learning.',
  },
  {
    index: '02',
    title: 'Software Engineering',
    summary: 'Full-stack web applications, Flask APIs, PostgreSQL architecture, and systems design.',
  },
  {
    index: '03',
    title: 'Security & Cloud',
    summary: 'Infrastructure automation, container delivery, network defense, and auditing.',
  },
  {
    index: '04',
    title: 'Design & Core Engineering',
    summary: 'Human-centered product design, embedded firmware, IoT, and robotics.',
  },
];

export function HomeView({
  careers,
  courses,
  scholarships,
  counts,
  bannerHeading,
  dataSource,
  onNavigate,
  onSelectCareer,
}: HomeViewProps) {
  return (
    <div>
      {/* Hero Split Section */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#4F46E5] tracking-wide mb-4">
                Career Guidance and Information Portal
              </p>
              <h1 className="text-[clamp(2.15rem,4vw,3.4rem)] font-bold tracking-tight leading-[1.08] text-[#0F1F4B] mb-5">
                {bannerHeading}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-[54ch] mb-8">
                Match your academic background, technical skills, and interests to engineering and technology career paths using transparent TF-IDF vectorization and Cosine Similarity ranking.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start Career Assessment
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('flask-code')}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-[#0F1F4B] hover:text-[#4F46E5] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Inspect Flask + ML Code
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-6 text-xs text-slate-500">
                {dataSource === 'postgresql'
                  ? 'Connected to live Aiven PostgreSQL tables'
                  : 'Preview mode using labeled sample listings'}
                <span className="mx-2" aria-hidden="true">·</span>
                Companion Python Flask starter included
              </p>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#0F1F4B] min-h-[300px] lg:min-h-[420px]">
              <SafeImage
                src="/src/assets/images/hero_campus_career_1797681466300.jpg"
                alt="University engineering students collaborating on career planning laptops"
                fallbackLabel="CareerPath Engineering Commons"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#091330]/85 via-[#091330]/40 to-transparent flex items-end p-5">
                <p className="text-xs text-white/90 font-medium">
                  TF-IDF text representation &amp; Cosine Similarity ranking across {counts.careers} career profiles
                </p>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">{counts.careers}</p>
              <p className="text-xs text-slate-500 mt-1">Structured career tracks</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">{counts.courses}</p>
              <p className="text-xs text-slate-500 mt-1">Degree &amp; skill programs</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">{counts.colleges}</p>
              <p className="text-xs text-slate-500 mt-1">Colleges ready to compare</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">9 Tables</p>
              <p className="text-xs text-slate-500 mt-1">Aiven PostgreSQL schema aligned</p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Career Categories + Editorial Media Pair */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F1F4B] tracking-tight">
              Explore Career Domains
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-[60ch]">
              Browse responsibilities, required skills, and educational qualifications across core technical and interdisciplinary fields.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('careers')}
            className="text-sm font-medium text-[#4F46E5] hover:text-[#0F1F4B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            View all careers
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.index}
              type="button"
              onClick={() => onNavigate('careers')}
              className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-[#4F46E5]/50 transition-colors cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <p className="font-mono text-xs text-slate-400 tabular-nums mb-3">{cat.index}.</p>
                <h3 className="text-base font-semibold text-[#0F1F4B] group-hover:text-[#4F46E5] transition-colors mb-2">
                  {cat.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{cat.summary}</p>
              </div>
              <span className="mt-5 text-xs font-medium text-[#4F46E5] inline-flex items-center gap-1">
                Explore domain
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>

        {/* Highlighted Career Paths paired with generated studio imagery */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
              <SafeImage
                src="/src/assets/images/career_engineering_lab_1797681465716.jpg"
                alt="Data science and software engineering desk setup"
                fallbackLabel="Software & Data Engineering"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <p className="text-xs text-slate-500 mb-2">
                {careers[0]?.category || 'Data & AI'}
                <span className="mx-2" aria-hidden="true">·</span>
                {careers[0]?.demandOutlook || 'High Growth'}
              </p>
              <h3 className="text-xl font-semibold text-[#0F1F4B] mb-2">
                {careers[0]?.title || 'Data Scientist'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                {careers[0]?.overview}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 tabular-nums">
                  {careers[0]?.avgSalaryRange}
                </span>
                {careers[0] && (
                  <button
                    type="button"
                    onClick={() => onSelectCareer(careers[0].id)}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer whitespace-nowrap"
                  >
                    View career details
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
              <SafeImage
                src="/src/assets/images/career_design_studio_1797681466820.jpg"
                alt="Product design and research workspace with grid sketches"
                fallbackLabel="Product Design & Research"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <p className="text-xs text-slate-500 mb-2">
                {careers[5]?.category || 'Design & Product'}
                <span className="mx-2" aria-hidden="true">·</span>
                {careers[5]?.demandOutlook || 'Steady Growth'}
              </p>
              <h3 className="text-xl font-semibold text-[#0F1F4B] mb-2">
                {careers[5]?.title || 'UI/UX & Product Designer'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                {careers[5]?.overview}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 tabular-nums">
                  {careers[5]?.avgSalaryRange}
                </span>
                {careers[5] && (
                  <button
                    type="button"
                    onClick={() => onSelectCareer(careers[5].id)}
                    className="text-xs font-semibold text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer whitespace-nowrap"
                  >
                    View career details
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F1F4B] tracking-tight">
                Featured Courses
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Degree tracks and applied skill programs mapped directly to target careers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="text-sm font-medium text-[#4F46E5] hover:text-[#0F1F4B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Browse all courses
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {courses.slice(0, 4).map((course) => (
              <div
                key={course.id}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <div className="md:col-span-6">
                  <p className="text-xs text-slate-500 mb-1">
                    {course.category}
                    <span className="mx-2" aria-hidden="true">·</span>
                    {course.level}
                  </p>
                  <h3 className="text-base font-semibold text-[#0F1F4B]">{course.title}</h3>
                </div>
                <div className="md:col-span-4 text-sm text-slate-600">
                  {course.relatedCareerTitles.slice(0, 2).join(', ')}
                </div>
                <div className="md:col-span-2 md:text-right text-sm font-medium text-slate-700 tabular-nums">
                  {course.duration}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scholarships & Colleges Teaser */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0F1F4B] tracking-tight">
                  Scholarship Highlights
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Official portal references are distinguished from sample listings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scholarships')}
                className="text-sm font-medium text-[#4F46E5] hover:text-[#0F1F4B] cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>

            <div className="space-y-4 flex-1">
              {scholarships.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <p className="text-xs text-slate-500 mb-1.5">
                    {item.category}
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span className={item.verificationStatus === 'Official Portal Reference' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                      {item.verificationStatus}
                    </span>
                  </p>
                  <h3 className="text-base font-semibold text-[#0F1F4B] mb-1">{item.name}</h3>
                  <p className="text-sm text-slate-600 mb-2">{item.provider}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {item.amount}
                    <span className="mx-2" aria-hidden="true">·</span>
                    Deadline: {item.deadline}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
              <SafeImage
                src="/src/assets/images/campus_colleges_aerial_1797681466456.jpg"
                alt="Modern university engineering campus courtyard at twilight"
                fallbackLabel="Engineering Colleges Directory"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col flex-1 justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#0F1F4B] mb-2">
                  Compare Engineering Colleges
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Evaluate locations, institution types, entrance exams, and approximate fee bands side by side before finalizing your shortlist.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('colleges')}
                className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1F4B] hover:bg-[#4F46E5] rounded-lg transition-colors cursor-pointer"
              >
                Open College Comparison
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Methodology Callout */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-[#0F1F4B] text-white rounded-2xl p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs text-indigo-200 font-medium mb-2">Recommendation Methodology</p>
            <h2 className="text-2xl font-bold tracking-tight mb-3">
              Built on TF-IDF vectorization and Cosine Similarity — explained clearly.
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed max-w-[65ch]">
              TF-IDF is a text representation technique that converts skills, interests, and career keywords into weighted numeric vectors. Cosine Similarity measures how closely aligned two vectors point. Together, they provide transparent content-based ranking — not a classification algorithm.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="px-6 py-3 text-sm font-semibold text-[#0F1F4B] bg-white hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Try the Assessment
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
