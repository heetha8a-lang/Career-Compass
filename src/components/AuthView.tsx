import { useState, useEffect, type FormEvent } from 'react';
import { apiRequest } from '../lib/api.ts';

interface AuthViewProps {
  onSuccess: (payload: {
    token: string;
    user: { id: number; fullName: string; email: string; role: 'student' | 'admin' };
  }) => void;
}

export function AuthView({ onSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [educationLevel, setEducationLevel] = useState('Undergraduate');
  const [academicStream, setAcademicStream] = useState('Computer Science & Engineering');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [adminStatus, setAdminStatus] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);

  useEffect(() => {
    if (mode === 'admin') {
      apiRequest<{ envConfigured: boolean; claimed: boolean }>('/api/admin/status')
        .then(setAdminStatus)
        .catch(() => setAdminStatus(null));
    }
  }, [mode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await apiRequest<{
          token: string;
          user: { id: number; fullName: string; email: string; role: 'student' | 'admin' };
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, password, educationLevel, academicStream }),
        });
        onSuccess(res);
      } else if (mode === 'login') {
        const res = await apiRequest<{
          token: string;
          user: { id: number; fullName: string; email: string; role: 'student' | 'admin' };
        }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onSuccess(res);
      } else {
        const needsClaim = adminStatus && !adminStatus.envConfigured && !adminStatus.claimed;
        const endpoint = needsClaim ? '/api/admin/claim' : '/api/admin/login';
        const res = await apiRequest<{
          token: string;
          user: { id: number; fullName: string; email: string; role: 'student' | 'admin' };
        }>(endpoint, {
          method: 'POST',
          body: JSON.stringify({ email: email || 'admin@portal.local', password }),
        });
        onSuccess(res);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const isClaimFlow =
    mode === 'admin' && Boolean(adminStatus && !adminStatus.envConfigured && !adminStatus.claimed);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14">
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-8">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-7" role="tablist">
          {(['login', 'register', 'admin'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={mode === tab}
              onClick={() => {
                setMode(tab);
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === tab
                  ? 'bg-white text-[#0F1F4B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1F4B]'
              }`}
            >
              {tab === 'login' ? 'Student Login' : tab === 'register' ? 'Register' : 'Admin'}
            </button>
          ))}
        </div>

        <h1 className="text-2xl font-bold text-[#0F1F4B] mb-1.5">
          {mode === 'login'
            ? 'Welcome back'
            : mode === 'register'
              ? 'Create your student account'
              : isClaimFlow
                ? 'First-run admin setup'
                : 'Administrator sign in'}
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          {mode === 'login'
            ? 'Access your saved careers, assessment history, and profile.'
            : mode === 'register'
              ? 'Passwords are hashed securely on the server with scrypt and random salt.'
              : isClaimFlow
                ? 'No ADMIN_PASSCODE is set in Secrets yet. Set the initial administrator password once to lock and claim admin access.'
                : 'Sign in with your administrator passcode or claimed password.'}
        </p>

        {error && (
          <div className="mb-5 p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:border-[#4F46E5]"
                placeholder="Ananya Sharma"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1.5">
              {mode === 'admin' ? 'Admin email (optional if using passcode)' : 'Email address'}
            </label>
            <input
              id="auth-email"
              type="email"
              required={mode !== 'admin'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:border-[#4F46E5]"
              placeholder={mode === 'admin' ? 'admin@portal.local' : 'student@college.edu'}
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1.5">
              {mode === 'admin' && !isClaimFlow
                ? 'Admin password / passcode'
                : 'Password (minimum 8 characters)'}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'login' || (mode === 'admin' && !isClaimFlow) ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:border-[#4F46E5]"
              placeholder="Enter password"
            />
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-level" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Education level
                </label>
                <select
                  id="auth-level"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  <option>High School (10+2)</option>
                  <option>Diploma</option>
                  <option>Undergraduate</option>
                  <option>Postgraduate</option>
                </select>
              </div>
              <div>
                <label htmlFor="auth-stream" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Academic stream
                </label>
                <input
                  id="auth-stream"
                  type="text"
                  value={academicStream}
                  onChange={(e) => setAcademicStream(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'register'
                ? 'Create Account'
                : mode === 'login'
                  ? 'Sign In'
                  : isClaimFlow
                    ? 'Claim Admin Account'
                    : 'Sign In as Admin'}
          </button>
        </form>

        <p className="mt-5 text-xs text-slate-500 text-center">
          Session tokens stay in memory only and are never saved in browser localStorage.
        </p>
      </div>
    </div>
  );
}
