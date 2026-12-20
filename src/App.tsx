'use client';

import { useState, useEffect, useCallback } from 'react';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { HomeView } from './components/HomeView.tsx';
import { AssessmentView } from './components/AssessmentView.tsx';
import { AuthView } from './components/AuthView.tsx';
import {
  CareersListView,
  CareerDetailView,
  CoursesView,
  CollegesView,
  ScholarshipsView,
  OpportunitiesView,
} from './components/CatalogViews.tsx';
import { StudentDashboard } from './components/StudentDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { FlaskCodeView } from './components/FlaskCodeView.tsx';
import { apiRequest } from './lib/api.ts';
import type {
  CareerItem,
  CourseItem,
  CollegeItem,
  ScholarshipItem,
  OpportunityItem,
} from '../shared/types.ts';

interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: 'student' | 'admin';
}

interface MetaPayload {
  dataSource: 'postgresql' | 'preview';
  portalInfo: { bannerHeading: string; announcement: string };
  counts: {
    careers: number;
    courses: number;
    colleges: number;
    scholarships: number;
    opportunities: number;
    students: number;
  };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedCareerId, setSelectedCareerId] = useState<number>(1);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [toast, setToast] = useState<string>('');

  const [meta, setMeta] = useState<MetaPayload>({
    dataSource: 'preview',
    portalInfo: {
      bannerHeading: 'Plan your engineering career with transparent, data-backed guidance.',
      announcement: 'Sample preview listings are clearly marked.',
    },
    counts: { careers: 0, courses: 0, colleges: 0, scholarships: 0, opportunities: 0, students: 0 },
  });

  const [careers, setCareers] = useState<CareerItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipItem[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [savedCareerIds, setSavedCareerIds] = useState<number[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const loadCatalog = useCallback(async () => {
    try {
      const [metaRes, carRes, couRes, colRes, schRes, oppRes] = await Promise.all([
        apiRequest<MetaPayload>('/api/meta'),
        apiRequest<{ items: CareerItem[] }>('/api/careers'),
        apiRequest<{ items: CourseItem[] }>('/api/courses'),
        apiRequest<{ items: CollegeItem[] }>('/api/colleges'),
        apiRequest<{ items: ScholarshipItem[] }>('/api/scholarships'),
        apiRequest<{ items: OpportunityItem[] }>('/api/opportunities'),
      ]);
      setMeta(metaRes);
      setCareers(carRes.items);
      setCourses(couRes.items);
      setColleges(colRes.items);
      setScholarships(schRes.items);
      setOpportunities(oppRes.items);
    } catch {
      // Keep UI resilient if API briefly unavailable
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCareer = (careerId: number) => {
    setSelectedCareerId(careerId);
    navigate('career-detail');
  };

  const handleToggleSaveCareer = async (careerId: number) => {
    if (!token || user?.role !== 'student') {
      showToast('Sign in as a student to save careers to your dashboard.');
      navigate('auth');
      return;
    }
    try {
      const res = await apiRequest<{ savedCareerIds: number[]; saved: boolean }>(
        `/api/student/saved-careers/${careerId}`,
        { method: 'POST', token },
      );
      setSavedCareerIds(res.savedCareerIds);
      showToast(res.saved ? 'Career saved to your dashboard.' : 'Career removed from saved list.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save career.');
    }
  };

  const handleExploreCourse = async (courseId: number) => {
    if (!token || user?.role !== 'student') {
      showToast('Sign in as a student to track explored courses.');
      navigate('auth');
      return;
    }
    try {
      await apiRequest(`/api/student/explored-courses/${courseId}`, {
        method: 'POST',
        token,
      });
      showToast('Added to recently explored courses on your dashboard.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update course history.');
    }
  };

  const handleAuthSuccess = async (payload: { token: string; user: AuthUser }) => {
    setToken(payload.token);
    setUser(payload.user);
    if (payload.user.role === 'admin') {
      navigate('admin');
    } else {
      try {
        const dash = await apiRequest<{ savedCareers: CareerItem[] }>('/api/student/dashboard', {
          token: payload.token,
        });
        setSavedCareerIds(dash.savedCareers.map((c) => c.id));
      } catch {
        setSavedCareerIds([]);
      }
      navigate('dashboard');
    }
  };

  const handleLogout = async () => {
    if (token) {
      await apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => undefined);
    }
    setToken(null);
    setUser(null);
    setSavedCareerIds([]);
    navigate('home');
    showToast('Signed out.');
  };

  const activeCareer = careers.find((c) => c.id === selectedCareerId) ?? careers[0];
  const relatedCoursesForCareer = activeCareer
    ? courses.filter(
        (course) =>
          course.relatedCareerIds.includes(activeCareer.id) ||
          course.relatedCareerTitles.some(
            (t) => t.toLowerCase() === activeCareer.title.toLowerCase(),
          ),
      )
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] text-[#0F172A]">
      <Navbar route={route} onNavigate={navigate} user={user} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#0F1F4B] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            careers={careers}
            courses={courses}
            scholarships={scholarships}
            counts={meta.counts}
            bannerHeading={meta.portalInfo.bannerHeading}
            dataSource={meta.dataSource}
            onNavigate={navigate}
            onSelectCareer={handleSelectCareer}
          />
        )}

        {route === 'assessment' && (
          <AssessmentView
            token={token}
            savedCareerIds={savedCareerIds}
            onToggleSaveCareer={handleToggleSaveCareer}
            onSelectCareer={handleSelectCareer}
          />
        )}

        {route === 'careers' && (
          <CareersListView
            careers={careers}
            savedCareerIds={savedCareerIds}
            onSelectCareer={handleSelectCareer}
            onToggleSave={handleToggleSaveCareer}
          />
        )}

        {route === 'career-detail' && activeCareer && (
          <CareerDetailView
            career={activeCareer}
            relatedCourses={relatedCoursesForCareer}
            isSaved={savedCareerIds.includes(activeCareer.id)}
            onBack={() => navigate('careers')}
            onToggleSave={handleToggleSaveCareer}
            onExploreCourse={handleExploreCourse}
          />
        )}

        {route === 'courses' && (
          <CoursesView courses={courses} onExploreCourse={handleExploreCourse} />
        )}

        {route === 'colleges' && <CollegesView colleges={colleges} />}

        {route === 'scholarships' && <ScholarshipsView scholarships={scholarships} />}

        {route === 'opportunities' && <OpportunitiesView opportunities={opportunities} />}

        {route === 'flask-code' && <FlaskCodeView />}

        {route === 'auth' && <AuthView onSuccess={handleAuthSuccess} />}

        {route === 'dashboard' && token && user?.role === 'student' && (
          <StudentDashboard
            token={token}
            onLogout={handleLogout}
            onNavigate={navigate}
            onSelectCareer={handleSelectCareer}
          />
        )}

        {route === 'admin' && token && user?.role === 'admin' && (
          <AdminDashboard
            token={token}
            onLogout={handleLogout}
            onCatalogChanged={loadCatalog}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="font-display text-sm font-bold text-[#0F1F4B]">CareerPath</p>
            <p className="text-xs text-slate-500 mt-1">
              Career Guidance and Information Portal · Content-based TF-IDF &amp; Cosine Similarity
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
            <button type="button" onClick={() => navigate('assessment')} className="hover:text-[#0F1F4B] cursor-pointer">
              Assessment
            </button>
            <button type="button" onClick={() => navigate('scholarships')} className="hover:text-[#0F1F4B] cursor-pointer">
              Scholarships
            </button>
            <button type="button" onClick={() => navigate('opportunities')} className="hover:text-[#0F1F4B] cursor-pointer">
              Opportunities
            </button>
            <button type="button" onClick={() => navigate('flask-code')} className="hover:text-[#0F1F4B] cursor-pointer">
              Flask Code
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
