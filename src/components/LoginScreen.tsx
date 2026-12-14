import React, { useState } from 'react';
import { GraduationCap, Lock, Mail, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { AuthUser } from '../types';
import { dataService } from '../services/dataService';

interface LoginScreenProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const mode = dataService.getMode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await dataService.signIn(email, password);
      dataService.saveAuthUser(user);
      onLoginSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (role: 'teacher' | 'student') => {
    const demoUser: AuthUser =
      role === 'teacher'
        ? {
            id: 'teacher-demo-1',
            name: 'Prof. Kavita Rao',
            email: 'teacher@oakridge.edu',
            role: 'teacher',
          }
        : {
            id: 'stu-101',
            name: 'Aarav Sharma',
            email: 'aarav.sharma@oakridge.edu',
            role: 'student',
            studentId: 'stu-101',
            rollNo: 101,
            classSection: '9-A',
          };

    dataService.saveAuthUser(demoUser);
    onLoginSuccess(demoUser);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-indigo-600 px-6 py-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Oakridge Academy</h1>
                <p className="text-indigo-100 text-xs">School Management Portal • 100-Student Edition</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/15 text-white">
              {mode === 'supabase' ? 'Supabase Live' : 'Local Demo'}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@oakridge.edu or aarav.sharma@oakridge.edu"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password (any 3+ chars in demo)"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition shadow-sm"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2.5 bg-white text-slate-500 font-medium">
                Instant 1-Click Demo Access
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => quickLogin('teacher')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 transition text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Test as Teacher</div>
                  <div className="text-xs text-indigo-700">Batch marks, 1-click attendance, PTM &amp; notices</div>
                </div>
              </div>
              <span className="text-xs font-bold text-indigo-600">Enter →</span>
            </button>

            <button
              type="button"
              onClick={() => quickLogin('student')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 transition text-left"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Test as Student (Roll #101 - Aarav Sharma)</div>
                  <div className="text-xs text-emerald-700">Class 9-A report card, attendance &amp; homework</div>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-600">Enter →</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
            <Users className="w-3.5 h-3.5" />
            <span>Pre-seeded with 100 students across Classes 9-A, 9-B, 10-A &amp; 10-B</span>
          </div>
        </div>
      </div>
    </div>
  );
};
