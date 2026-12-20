import { useState, useEffect, type FormEvent } from 'react';
import { LogOut, ArrowRight, Check } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type {
  StudentProfile,
  CareerItem,
  CourseItem,
  RecommendationResult,
  ScholarshipItem,
  OpportunityItem,
} from '../../shared/types.ts';
import type { AppRoute } from './Navbar.tsx';

interface StudentDashboardProps {
  token: string;
  onLogout: () => void;
  onNavigate: (route: AppRoute) => void;
  onSelectCareer: (careerId: number) => void;
}

interface DashboardPayload {
  profile: StudentProfile;
  savedCareers: CareerItem[];
  exploredCourses: CourseItem[];
  recommendations: RecommendationResult[];
  scholarships: ScholarshipItem[];
  opportunities: OpportunityItem[];
}

export function StudentDashboard({
  token,
  onLogout,
  onNavigate,
  onSelectCareer,
}: StudentDashboardProps) {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [form, setForm] = useState<StudentProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<DashboardPayload>('/api/student/dashboard', { token })
      .then((res) => {
        setData(res);
        setForm(res.profile);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load dashboard.'));
  }, [token]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSavedNotice('');
    setError('');
    try {
      const res = await apiRequest<{ profile: StudentProfile }>('/api/student/profile', {
        method: 'PUT',
        token,
        body: JSON.stringify(form),
      });
      setForm(res.profile);
      setData((prev) => (prev ? { ...prev, profile: res.profile } : prev));
      setSavedNotice('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!data || !form) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
          {error || 'Loading your student dashboard...'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-[#4F46E5] mb-1">Student Dashboard</p>
          <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight">
            Welcome, {data.profile.fullName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {data.profile.email}
            <span className="mx-2" aria-hidden="true">·</span>
            {data.profile.educationLevel}
            {data.profile.academicStream && (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                {data.profile.academicStream}
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Run Assessment
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">
            {data.recommendations.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Ranked recommendations</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">
            {data.savedCareers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Saved careers</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">
            {data.exploredCourses.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Recently explored courses</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-2xl font-bold text-[#0F1F4B] tabular-nums">
            {data.opportunities.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Opportunities highlighted</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Editable Student Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#0F1F4B]">Student Profile</h2>
          <p className="text-xs text-slate-500">
            Keep your qualifications, skills, and interests current to sharpen TF-IDF career matching.
          </p>

          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}
          {savedNotice && (
            <div className="p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg inline-flex items-center gap-1.5 w-full">
              <Check className="w-3.5 h-3.5" />
              {savedNotice}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Education level</label>
              <select
                value={form.educationLevel}
                onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>High School (10+2)</option>
                <option>Diploma</option>
                <option>Undergraduate</option>
                <option>Postgraduate</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Qualification</label>
              <input
                type="text"
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                placeholder="e.g., B.Tech CSE (3rd Year)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic stream</label>
              <input
                type="text"
                value={form.academicStream}
                onChange={(e) => setForm({ ...form, academicStream: e.target.value })}
                placeholder="Computer Science"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Skills</label>
            <input
              type="text"
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              placeholder="Python, SQL, Flask, HTML, CSS, Scikit-learn"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Interests</label>
            <textarea
              rows={2}
              value={form.interests}
              onChange={(e) => setForm({ ...form, interests: e.target.value })}
              placeholder="Data analysis, machine learning, web platforms..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Preferred career field</label>
              <input
                type="text"
                value={form.preferredField}
                onChange={(e) => setForm({ ...form, preferredField: e.target.value })}
                placeholder="Data & AI"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Preferred location</label>
              <input
                type="text"
                value={form.preferredLocation}
                onChange={(e) => setForm({ ...form, preferredLocation: e.target.value })}
                placeholder="Bengaluru / Remote"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F1F4B] hover:bg-[#4F46E5] rounded-lg transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </form>

        {/* Saved Careers, Recommendations & Courses */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0F1F4B] mb-3">Latest Career Recommendations</h2>
            {data.recommendations.length === 0 ? (
              <p className="text-xs text-slate-600">
                No recommendations saved yet. Complete the career assessment to rank matching careers.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recommendations.slice(0, 4).map((rec) => (
                  <div key={rec.career.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectCareer(rec.career.id)}
                        className="text-sm font-semibold text-[#0F1F4B] hover:text-[#4F46E5] cursor-pointer text-left"
                      >
                        {rec.career.title}
                      </button>
                      <p className="text-xs text-slate-500">{rec.career.category}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#4F46E5] tabular-nums">
                      {rec.similarityScore.toFixed(4)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0F1F4B] mb-3">Saved Careers</h2>
            {data.savedCareers.length === 0 ? (
              <p className="text-xs text-slate-600">Save careers from the directory or recommendations to track them here.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.savedCareers.map((career) => (
                  <div key={career.id} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#0F1F4B]">{career.title}</span>
                    <button
                      type="button"
                      onClick={() => onSelectCareer(career.id)}
                      className="text-xs font-semibold text-[#4F46E5] cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#0F1F4B] mb-3">Recently Explored Courses</h2>
            {data.exploredCourses.length === 0 ? (
              <p className="text-xs text-slate-600">Click "Save to explored" on any course to keep it handy here.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.exploredCourses.map((course) => (
                  <div key={course.id} className="py-2.5">
                    <p className="text-sm font-medium text-[#0F1F4B]">{course.title}</p>
                    <p className="text-xs text-slate-500">{course.duration} · {course.level}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
