import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppRoute =
  | 'home'
  | 'assessment'
  | 'careers'
  | 'career-detail'
  | 'courses'
  | 'colleges'
  | 'scholarships'
  | 'opportunities'
  | 'auth'
  | 'dashboard'
  | 'admin'
  | 'flask-code';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: { fullName: string; role: 'student' | 'admin' } | null;
}

const NAV_LINKS: Array<{ route: AppRoute; label: string }> = [
  { route: 'careers', label: 'Careers' },
  { route: 'courses', label: 'Courses' },
  { route: 'colleges', label: 'Colleges' },
  { route: 'opportunities', label: 'Opportunities' },
  { route: 'flask-code', label: 'Flask Code' },
];

export function Navbar({ route, onNavigate, user }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  const primaryActionLabel = user
    ? user.role === 'admin'
      ? 'Admin Console'
      : 'Dashboard'
    : 'Sign In';

  const primaryActionTarget: AppRoute = user
    ? user.role === 'admin'
      ? 'admin'
      : 'dashboard'
    : 'auth';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="font-display text-lg font-bold tracking-tight text-[#0F1F4B] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#4F46E5] transition-colors"
        >
          CareerPath
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => {
            const active =
              route === link.route ||
              (link.route === 'careers' && route === 'career-detail');
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => go(link.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b-2 ${
                  active
                    ? 'text-[#0F1F4B] border-[#4F46E5]'
                    : 'text-slate-600 border-transparent hover:text-[#0F1F4B] hover:border-slate-300'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => go(primaryActionTarget)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F1F4B] hover:bg-[#4F46E5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryActionLabel}
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 text-slate-700 hover:text-[#0F1F4B] min-w-[44px] min-h-[44px] flex items-center justify-center"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <button
              key={link.route}
              type="button"
              onClick={() => go(link.route)}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F1F4B] rounded-lg"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => go('scholarships')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F1F4B] rounded-lg"
          >
            Scholarships
          </button>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => go(primaryActionTarget)}
              className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1F4B] hover:bg-[#4F46E5] rounded-lg"
            >
              {primaryActionLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
