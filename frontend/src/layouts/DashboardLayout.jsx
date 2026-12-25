import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, PenLine, LogOut } from 'lucide-react';
import QuillioLogo from '../components/QuillioLogo';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function DashboardLayout({ title, subtitle, navItems, activeTab, onTabChange, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Signed out.');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-surface flex flex-col">
        <div className="px-6 py-5 flex items-center justify-between border-b border-border">
          <QuillioLogo size="sm" />
          <Link to="/" className="text-xs font-medium text-muted hover:text-ink inline-flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Site
          </Link>
        </div>

        <nav className="p-4 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible flex-1">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </span>
                {badge !== undefined && badge > 0 && (
                  <span className="rounded-full bg-accent text-white text-[10px] font-semibold px-2 py-0.5">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-border space-y-3">
          <Link to="/write" className="btn-primary w-full py-2.5 text-xs">
            <PenLine className="h-3.5 w-3.5" /> New Story
          </Link>
          <div className="flex items-center gap-3 px-2 pt-1">
            <Avatar src={user?.profilePicture} name={user?.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink truncate">{user?.name}</p>
              <p className="text-[11px] text-muted truncate capitalize">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-full p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="border-b border-border bg-surface/60 px-6 sm:px-10 py-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink tracking-[-0.015em]">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
            </div>
            <Link to="/write" className="btn-accent py-2.5 px-5 lg:hidden self-start">
              <PenLine className="h-4 w-4" /> New Story
            </Link>
          </div>
        </header>

        <main className="px-6 sm:px-10 py-8">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
