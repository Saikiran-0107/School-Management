import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, CheckCheck, Save } from 'lucide-react';
import {
  AttendanceStatus,
  AuthUser,
  CLASS_SECTIONS,
  ClassSection,
  PortalState,
} from '../types';
import { dataService } from '../services/dataService';
import { formatReadableDate, toISODate } from '../utils/formatters';

interface AttendanceModuleProps {
  user: AuthUser;
  state: PortalState;
  onStateChange: (next: PortalState) => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Absent', 'Late'];

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({
  user,
  state,
  onStateChange,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(toISODate(new Date()));
  const [selectedClass, setSelectedClass] = useState<ClassSection>('9-A');
  const [draftStatus, setDraftStatus] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  const classStudents = useMemo(
    () =>
      state.students
        .filter((s) => s.class_section === selectedClass)
        .sort((a, b) => a.roll_no - b.roll_no),
    [state.students, selectedClass]
  );

  // Default all 25 students to 'Present' unless an attendance row exists for selectedDate
  useEffect(() => {
    const nextMap: Record<string, AttendanceStatus> = {};
    for (const student of classStudents) {
      const existing = state.attendance.find(
        (a) => a.student_id === student.id && a.date === selectedDate
      );
      nextMap[student.id] = existing ? existing.status : 'Present';
    }
    setDraftStatus(nextMap);
    setSavedBanner('');
  }, [classStudents, state.attendance, selectedDate]);

  const handleMarkAllPresent = () => {
    const nextMap: Record<string, AttendanceStatus> = {};
    for (const s of classStudents) {
      nextMap[s.id] = 'Present';
    }
    setDraftStatus(nextMap);
    setSavedBanner('');
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    setSavedBanner('');
    try {
      const entries = classStudents.map((s) => ({
        student_id: s.id,
        status: draftStatus[s.id] || 'Present',
      }));

      const updatedAttendance = await dataService.upsertBatchAttendance(selectedDate, entries);
      if (dataService.getMode() === 'supabase') {
        const refreshed = await dataService.fetchPortalState();
        onStateChange(refreshed);
      } else {
        onStateChange({ ...state, attendance: updatedAttendance });
      }
      setSavedBanner(
        `Attendance saved for Class ${selectedClass} on ${formatReadableDate(selectedDate)}.`
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // TEACHER 1-CLICK ATTENDANCE VIEW
  // ============================================================================
  if (user.role === 'teacher') {
    const presentCount = classStudents.filter((s) => draftStatus[s.id] === 'Present').length;
    const absentCount = classStudents.filter((s) => draftStatus[s.id] === 'Absent').length;
    const lateCount = classStudents.filter((s) => draftStatus[s.id] === 'Late').length;

    return (
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">1-Click Daily Attendance</h2>
            <p className="text-sm text-slate-500">
              All 25 students default to Present — tap only exceptions and click Save
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleMarkAllPresent}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-2"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600" />
              Mark All Present
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Class / Section
              </label>
              <div className="flex rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                {CLASS_SECTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSelectedClass(sec)}
                    className={`px-4 py-2 text-sm font-semibold transition ${
                      selectedClass === sec
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Class {sec}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800">
              Present: {presentCount}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-rose-100 text-rose-800">
              Absent: {absentCount}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800">
              Late: {lateCount}
            </span>
          </div>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            <Check className="w-4 h-4 text-emerald-600" />
            {savedBanner}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                  <th className="py-3 px-4 font-semibold">Roll #</th>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Parent Contact</th>
                  <th className="py-3 px-4 font-semibold text-right">Status Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {classStudents.map((student) => {
                  const current = draftStatus[student.id] || 'Present';
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-600">
                        #{student.roll_no}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {student.full_name}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-500">
                        {student.parent_phone}
                      </td>
                      <td className="py-2 px-4 text-right">
                        <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-100 gap-1">
                          {STATUS_OPTIONS.map((status) => {
                            const active = current === status;
                            const activeClass =
                              status === 'Present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : status === 'Absent'
                                  ? 'bg-rose-600 text-white shadow-sm'
                                  : 'bg-amber-500 text-white shadow-sm';

                            return (
                              <button
                                key={status}
                                type="button"
                                onClick={() =>
                                  setDraftStatus((prev) => ({ ...prev, [student.id]: status }))
                                }
                                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                                  active
                                    ? activeClass
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                                }`}
                              >
                                {status}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STUDENT PERSONAL ATTENDANCE VIEW
  // ============================================================================
  const myRecords = [...state.attendance]
    .filter((a) => a.student_id === user.studentId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const presentDays = myRecords.filter((a) => a.status === 'Present').length;
  const lateDays = myRecords.filter((a) => a.status === 'Late').length;
  const absentDays = myRecords.filter((a) => a.status === 'Absent').length;
  const pct =
    myRecords.length > 0
      ? Math.round(((presentDays + lateDays) / myRecords.length) * 100)
      : 100;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Attendance Record</h2>
        <p className="text-sm text-slate-500">
          Roll #{user.rollNo} • Class {user.classSection} • {pct}% Overall Attendance
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Attendance %</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{pct}%</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-emerald-600">Present</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{presentDays}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-amber-600">Late</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{lateDays}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase text-rose-600">Absent</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{absentDays}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
              <th className="py-3 px-4 font-semibold">Date</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {myRecords.map((rec) => (
              <tr key={rec.id}>
                <td className="py-3 px-4 font-medium text-slate-900">
                  {formatReadableDate(rec.date)}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${
                      rec.status === 'Present'
                        ? 'bg-emerald-100 text-emerald-800'
                        : rec.status === 'Late'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {rec.status}
                  </span>
                </td>
              </tr>
            ))}
            {myRecords.length === 0 && (
              <tr>
                <td colSpan={2} className="py-6 px-4 text-center text-slate-500">
                  No attendance entries recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
