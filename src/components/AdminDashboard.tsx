import { useState, useEffect, type FormEvent } from 'react';
import { LogOut, Trash2, Plus } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
} from '../../shared/types.ts';

interface AdminDashboardProps {
  token: string;
  onLogout: () => void;
  onCatalogChanged: () => void;
}

interface AdminOverview {
  dataSource: 'postgresql' | 'preview';
  pg: {
    configured: boolean;
    connected: boolean;
    tablesFound: string[];
    note: string;
  };
  portalInfo: { bannerHeading: string; announcement: string };
  students: Array<{
    id: number;
    fullName: string;
    email: string;
    educationLevel: string;
    academicStream: string;
    preferredField: string;
    createdAt: string;
  }>;
  careers: CareerItem[];
  courses: CourseItem[];
  colleges: CollegeItem[];
  scholarships: ScholarshipItem[];
  opportunities: OpportunityItem[];
}

type AdminTab = 'overview' | 'careers' | 'courses' | 'colleges' | 'scholarships' | 'opportunities' | 'students';

export function AdminDashboard({ token, onLogout, onCatalogChanged }: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Lightweight add forms
  const [bannerHeading, setBannerHeading] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [newCareer, setNewCareer] = useState({ title: '', category: 'Software Engineering', overview: '', requiredSkills: '', qualifications: '' });
  const [newCourse, setNewCourse] = useState({ title: '', duration: '8 Weeks', level: 'Undergraduate', description: '', relatedCareerTitles: '' });
  const [newCollege, setNewCollege] = useState({ name: '', location: '', type: 'Government', availableCourses: '', annualFeeRange: '', entranceExam: '', websiteUrl: '' });
  const [newScholarship, setNewScholarship] = useState({ name: '', provider: '', amount: '', deadline: '', eligibility: '', applicationUrl: '' });
  const [newOpp, setNewOpp] = useState({ title: '', company: '', location: '', type: 'Internship', requiredSkills: '', stipendOrSalary: '', deadline: '' });

  const loadOverview = async () => {
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview', { token });
      setData(res);
      setBannerHeading(res.portalInfo.bannerHeading);
      setAnnouncement(res.portalInfo.announcement);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAction = async (fn: () => Promise<void>, successMessage: string) => {
    setError('');
    setNotice('');
    try {
      await fn();
      setNotice(successMessage);
      await loadOverview();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  const savePortalInfo = (e: FormEvent) => {
    e.preventDefault();
    handleAction(
      () =>
        apiRequest('/api/admin/portal-info', {
          method: 'PUT',
          token,
          body: JSON.stringify({ bannerHeading, announcement }),
        }).then(() => undefined),
      'Portal website information updated.',
    );
  };

  if (!data) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
          {error || 'Loading administrator console...'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-[#4F46E5] mb-1">Role-Protected Administration</p>
          <h1 className="text-3xl font-bold text-[#0F1F4B] tracking-tight">Admin Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Data source: {data.dataSource === 'postgresql' ? 'Aiven PostgreSQL' : 'Preview Store'}
            <span className="mx-2" aria-hidden="true">·</span>
            {data.pg.note}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-fit max-w-full">
        {(['overview', 'careers', 'courses', 'colleges', 'scholarships', 'opportunities', 'students'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t);
              setError('');
              setNotice('');
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
              tab === t ? 'bg-white text-[#0F1F4B] shadow-sm' : 'text-slate-600'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">{error}</div>}
      {notice && <div className="p-3 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">{notice}</div>}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              ['Careers', data.careers.length],
              ['Courses', data.courses.length],
              ['Colleges', data.colleges.length],
              ['Scholarships', data.scholarships.length],
              ['Opportunities', data.opportunities.length],
              ['Students', data.students.length],
            ].map(([label, val]) => (
              <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xl font-bold text-[#0F1F4B] tabular-nums">{val}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <form onSubmit={savePortalInfo} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0F1F4B]">Website Information</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hero Heading</label>
              <input
                type="text"
                value={bannerHeading}
                onChange={(e) => setBannerHeading(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Announcement Note</label>
              <input
                type="text"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg cursor-pointer"
            >
              Save Website Copy
            </button>
          </form>
        </div>
      )}

      {tab === 'careers' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(
                () =>
                  apiRequest('/api/admin/careers', {
                    method: 'POST',
                    token,
                    body: JSON.stringify(newCareer),
                  }).then(() => setNewCareer({ title: '', category: 'Software Engineering', overview: '', requiredSkills: '', qualifications: '' })),
                'Career added.',
              );
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input required placeholder="Career title" value={newCareer.title} onChange={(e) => setNewCareer({ ...newCareer, title: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Category" value={newCareer.category} onChange={(e) => setNewCareer({ ...newCareer, category: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Required skills (comma separated)" value={newCareer.requiredSkills} onChange={(e) => setNewCareer({ ...newCareer, requiredSkills: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Qualifications" value={newCareer.qualifications} onChange={(e) => setNewCareer({ ...newCareer, qualifications: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <textarea placeholder="Career overview" rows={2} value={newCareer.overview} onChange={(e) => setNewCareer({ ...newCareer, overview: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-fit inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] rounded-lg cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Career
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {data.careers.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F4B]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.category} · {item.requiredSkills.slice(0, 4).join(', ')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(() => apiRequest(`/api/admin/careers/${item.id}`, { method: 'DELETE', token }).then(() => undefined), 'Career deleted.')}
                  aria-label={`Delete ${item.title}`}
                  className="p-2 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(
                () =>
                  apiRequest('/api/admin/courses', { method: 'POST', token, body: JSON.stringify(newCourse) }).then(() =>
                    setNewCourse({ title: '', duration: '8 Weeks', level: 'Undergraduate', description: '', relatedCareerTitles: '' }),
                  ),
                'Course added.',
              );
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input required placeholder="Course title" value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Duration" value={newCourse.duration} onChange={(e) => setNewCourse({ ...newCourse, duration: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Level" value={newCourse.level} onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Related careers (comma separated)" value={newCourse.relatedCareerTitles} onChange={(e) => setNewCourse({ ...newCourse, relatedCareerTitles: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <textarea placeholder="Description" rows={2} value={newCourse.description} onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-fit inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] rounded-lg cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Course
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {data.courses.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F4B]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.duration} · {item.level}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(() => apiRequest(`/api/admin/courses/${item.id}`, { method: 'DELETE', token }).then(() => undefined), 'Course deleted.')}
                  aria-label={`Delete ${item.title}`}
                  className="p-2 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'colleges' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(
                () =>
                  apiRequest('/api/admin/colleges', { method: 'POST', token, body: JSON.stringify(newCollege) }).then(() =>
                    setNewCollege({ name: '', location: '', type: 'Government', availableCourses: '', annualFeeRange: '', entranceExam: '', websiteUrl: '' }),
                  ),
                'College added.',
              );
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input required placeholder="College name" value={newCollege.name} onChange={(e) => setNewCollege({ ...newCollege, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Location" value={newCollege.location} onChange={(e) => setNewCollege({ ...newCollege, location: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={newCollege.type} onChange={(e) => setNewCollege({ ...newCollege, type: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option>Government</option>
              <option>Autonomous</option>
              <option>Deemed University</option>
              <option>Private</option>
            </select>
            <input placeholder="Entrance exam" value={newCollege.entranceExam} onChange={(e) => setNewCollege({ ...newCollege, entranceExam: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Available courses (comma separated)" value={newCollege.availableCourses} onChange={(e) => setNewCollege({ ...newCollege, availableCourses: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Website URL (https://...)" value={newCollege.websiteUrl} onChange={(e) => setNewCollege({ ...newCollege, websiteUrl: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-fit inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] rounded-lg cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add College
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {data.colleges.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F4B]">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.type} · {item.location}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(() => apiRequest(`/api/admin/colleges/${item.id}`, { method: 'DELETE', token }).then(() => undefined), 'College deleted.')}
                  aria-label={`Delete ${item.name}`}
                  className="p-2 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'scholarships' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(
                () =>
                  apiRequest('/api/admin/scholarships', { method: 'POST', token, body: JSON.stringify(newScholarship) }).then(() =>
                    setNewScholarship({ name: '', provider: '', amount: '', deadline: '', eligibility: '', applicationUrl: '' }),
                  ),
                'Scholarship added.',
              );
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input required placeholder="Scholarship name" value={newScholarship.name} onChange={(e) => setNewScholarship({ ...newScholarship, name: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Provider" value={newScholarship.provider} onChange={(e) => setNewScholarship({ ...newScholarship, provider: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Amount" value={newScholarship.amount} onChange={(e) => setNewScholarship({ ...newScholarship, amount: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Deadline" value={newScholarship.deadline} onChange={(e) => setNewScholarship({ ...newScholarship, deadline: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Eligibility" value={newScholarship.eligibility} onChange={(e) => setNewScholarship({ ...newScholarship, eligibility: e.target.value })} className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-fit inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] rounded-lg cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Scholarship
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {data.scholarships.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F4B]">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.provider} · {item.amount}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(() => apiRequest(`/api/admin/scholarships/${item.id}`, { method: 'DELETE', token }).then(() => undefined), 'Scholarship deleted.')}
                  aria-label={`Delete ${item.name}`}
                  className="p-2 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'opportunities' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAction(
                () =>
                  apiRequest('/api/admin/opportunities', { method: 'POST', token, body: JSON.stringify(newOpp) }).then(() =>
                    setNewOpp({ title: '', company: '', location: '', type: 'Internship', requiredSkills: '', stipendOrSalary: '', deadline: '' }),
                  ),
                'Opportunity added.',
              );
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input required placeholder="Role title" value={newOpp.title} onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Company" value={newOpp.company} onChange={(e) => setNewOpp({ ...newOpp, company: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <select value={newOpp.type} onChange={(e) => setNewOpp({ ...newOpp, type: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
              <option>Internship</option>
              <option>Job</option>
            </select>
            <input placeholder="Location" value={newOpp.location} onChange={(e) => setNewOpp({ ...newOpp, location: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Required skills" value={newOpp.requiredSkills} onChange={(e) => setNewOpp({ ...newOpp, requiredSkills: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <input placeholder="Stipend or salary" value={newOpp.stipendOrSalary} onChange={(e) => setNewOpp({ ...newOpp, stipendOrSalary: e.target.value })} className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            <button type="submit" className="w-fit inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] rounded-lg cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Opportunity
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {data.opportunities.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F4B]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.company} · {item.type} · {item.verificationStatus}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(() => apiRequest(`/api/admin/opportunities/${item.id}`, { method: 'DELETE', token }).then(() => undefined), 'Opportunity deleted.')}
                  aria-label={`Delete ${item.title}`}
                  className="p-2 text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {data.students.length === 0 ? (
            <div className="p-8 text-sm text-slate-600">No students have registered in this session yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[#F6F8FC] border-b border-slate-200 text-xs text-slate-600">
                    <th className="px-5 py-3 font-semibold">Student</th>
                    <th className="px-5 py-3 font-semibold">Email</th>
                    <th className="px-5 py-3 font-semibold">Education</th>
                    <th className="px-5 py-3 font-semibold">Stream</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs text-slate-700">
                  {data.students.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3 font-medium text-[#0F1F4B]">{s.fullName}</td>
                      <td className="px-5 py-3">{s.email}</td>
                      <td className="px-5 py-3">{s.educationLevel || '—'}</td>
                      <td className="px-5 py-3">{s.academicStream || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
