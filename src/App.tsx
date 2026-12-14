import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  RefreshCw,
  Repeat,
  Users,
  Video,
} from 'lucide-react';
import { AttendanceModule } from './components/AttendanceModule';
import { LoginScreen } from './components/LoginScreen';
import { MarksModule } from './components/MarksModule';
import { MeetingsModule } from './components/MeetingsModule';
import { NoticesModule } from './components/NoticesModule';
import { OverviewDashboard, TabKey } from './components/OverviewDashboard';
import { StudentsModule } from './components/StudentsModule';
import { dataService } from './services/dataService';
import { AuthUser, PortalState } from './types';

export const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(() => dataService.getSavedAuthUser());
  const [state, setState] = useState<PortalState | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const mode = dataService.getMode();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    dataService
      .fetchPortalState()
      .then((loaded) => {
        if (!cancelled) {
          setState(loaded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load school data');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleLogout = async () => {
    await dataService.signOut();
    setUser(null);
    setActiveTab('overview');
  };

  const handleQuickRoleToggle = () => {
    if (!user) return;
    const nextUser: AuthUser =
      user.role === 'teacher'
        ? {
            id: 'stu-101',
            name: 'Aarav Sharma',
            email: 'aarav.sharma@oakridge.edu',
            role: 'student',
            studentId: 'stu-101',
            rollNo: 101,
            classSection: '9-A',
          }
        : {
            id: 'teacher-demo-1',
            name: 'Prof. Kavita Rao',
            email: 'teacher@oakridge.edu',
            role: 'teacher',
          };

    dataService.saveAuthUser(nextUser);
    setUser(nextUser);
    setActiveTab('overview');
  };

  const handleResetDemo = () => {
    const fresh = dataService.resetLocalDemoData();
    setState(fresh);
  };

  if (!user) {
    return <LoginScreen onLoginSuccess={setUser} />;
  }

  const navItems: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    ...(user.role === 'teacher'
      ? [{ key: 'students' as TabKey, label: `Students (${state?.students.length ?? 100})`, icon: Users }]
      : []),
    {
      key: 'marks',
      label: user.role === 'teacher' ? 'Batch Marks' : 'Report Card',
      icon: BookOpen,
    },
    { key: 'attendance', label: 'Attendance', icon: ClipboardCheck },
    { key: 'meetings', label: 'Meetings & PTM', icon: Video },
    { key: 'notices', label: 'Holidays & Notices', icon: Megaphone },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm sm:text-base">
                  Oakridge Academy
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {mode === 'supabase' ? 'Supabase Live' : `Local Demo (${state?.students.length ?? 100} Students)`}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {user.name} •{' '}
                {user.role === 'teacher'
                  ? 'Faculty Admin'
                  : `Roll #${user.rollNo} (${user.classSection})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'local' && (
              <>
                <button
                  type="button"
                  onClick={handleQuickRoleToggle}
                  className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {user.role === 'teacher' ? 'Switch to Student #101' : 'Switch to Teacher'}
                  </span>
                  <span className="sm:hidden">Switch Role</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  title="Reset seeded 50-student data"
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-slate-100">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {loading && !state && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Loading Oakridge Academy portal...
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-sm mb-4">
            {error}
          </div>
        )}

        {state && (
          <>
            {activeTab === 'overview' && (
              <OverviewDashboard user={user} state={state} onNavigate={setActiveTab} />
            )}
            {activeTab === 'students' && user.role === 'teacher' && (
              <StudentsModule state={state} onStateChange={setState} />
            )}
            {activeTab === 'marks' && (
              <MarksModule user={user} state={state} onStateChange={setState} />
            )}
            {activeTab === 'attendance' && (
              <AttendanceModule user={user} state={state} onStateChange={setState} />
            )}
            {activeTab === 'meetings' && (
              <MeetingsModule user={user} state={state} onStateChange={setState} />
            )}
            {activeTab === 'notices' && (
              <NoticesModule user={user} state={state} onStateChange={setState} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
