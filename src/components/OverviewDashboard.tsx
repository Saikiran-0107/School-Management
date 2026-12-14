import React from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Megaphone,
  PartyPopper,
  Users,
  Video,
} from 'lucide-react';
import { AuthUser, CLASS_SECTIONS, PortalState } from '../types';
import {
  calculateGrade,
  daysUntilDate,
  formatReadableDate,
  toISODate,
} from '../utils/formatters';

export type TabKey = 'overview' | 'students' | 'marks' | 'attendance' | 'meetings' | 'notices';

interface OverviewDashboardProps {
  user: AuthUser;
  state: PortalState;
  onNavigate: (tab: TabKey) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  user,
  state,
  onNavigate,
}) => {
  const todayISO = toISODate(new Date());

  const upcomingMeetings = [...state.meetings]
    .filter((m) => {
      if (m.date < todayISO) return false;
      if (user.role === 'student') {
        return (
          m.audience === 'All' ||
          m.audience === `Class ${user.classSection}`
        );
      }
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const nextMeeting = upcomingMeetings[0];

  const upcomingHolidays = [...state.holidays_notices]
    .filter((n) => n.type === 'holiday' && n.event_date >= todayISO)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const nextHoliday = upcomingHolidays[0];

  if (user.role === 'teacher') {
    const totalStudents = state.students.length;
    const todayRecords = state.attendance.filter((a) => a.date === todayISO);
    const presentToday = todayRecords.filter((a) => a.status === 'Present').length;
    const lateToday = todayRecords.filter((a) => a.status === 'Late').length;
    const absentToday = todayRecords.filter((a) => a.status === 'Absent').length;

    const allPercentages = state.marks.map((m) => (m.marks_obtained / m.max_marks) * 100);
    const schoolAverage =
      allPercentages.length > 0
        ? Math.round(allPercentages.reduce((acc, v) => acc + v, 0) / allPercentages.length)
        : 0;

    const calcClassAvg = (ids: Set<string>) => {
      const relevant = state.marks.filter((m) => ids.has(m.student_id));
      if (!relevant.length) return 0;
      const sum = relevant.reduce((acc, m) => acc + (m.marks_obtained / m.max_marks) * 100, 0);
      return Math.round(sum / relevant.length);
    };

    const countPresentInClass = (ids: Set<string>) =>
      todayRecords.filter((a) => ids.has(a.student_id) && a.status === 'Present').length;

    const sectionCards = CLASS_SECTIONS.map((sec) => {
      const ids = new Set(
        state.students.filter((s) => s.class_section === sec).map((s) => s.id)
      );
      return {
        section: `Class ${sec}`,
        count: ids.size,
        present: countPresentInClass(ids),
        avg: calcClassAvg(ids),
      };
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Faculty Overview</h2>
            <p className="text-sm text-slate-500">
              Batch operations across {CLASS_SECTIONS.length} sections ({totalStudents} students) • {formatReadableDate(todayISO)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('attendance')}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition flex items-center gap-2"
            >
              <ClipboardCheck className="w-4 h-4" />
              Mark Today&apos;s Attendance
            </button>
            <button
              onClick={() => onNavigate('marks')}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              Batch Enter Marks
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Total Students</span>
              <Users className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">{totalStudents}</div>
            <p className="mt-1 text-xs text-slate-500">Across {CLASS_SECTIONS.join(', ')}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Today&apos;s Attendance</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">
              {presentToday}/{totalStudents}
              <span className="text-sm font-semibold text-emerald-600 ml-2">Present</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {absentToday} Absent • {lateToday} Late
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>School Average</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">{schoolAverage}%</div>
            <p className="mt-1 text-xs text-slate-500">
              Overall Grade: <span className="font-semibold text-slate-700">{calculateGrade(schoolAverage)}</span>
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Upcoming Holiday</span>
              <PartyPopper className="w-4 h-4 text-purple-600" />
            </div>
            {nextHoliday ? (
              <>
                <div className="mt-3 text-lg font-bold text-slate-900 truncate" title={nextHoliday.title}>
                  {nextHoliday.title}
                </div>
                <p className="mt-1 text-xs text-purple-700 font-medium">
                  {formatReadableDate(nextHoliday.event_date)} ({daysUntilDate(nextHoliday.event_date)}d away)
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No upcoming holidays scheduled.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Section Snapshot ({totalStudents} Students)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sectionCards.map((sec) => (
                <div key={sec.section} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{sec.section}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                      {sec.count} Students
                    </span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Present Today:</span>
                    <span className="font-semibold text-slate-900">{sec.present}/{sec.count}</span>
                  </div>
                  <div className="flex justify-between text-sm text-slate-600">
                    <span>Exam Average:</span>
                    <span className="font-semibold text-slate-900">
                      {sec.avg}% ({calculateGrade(sec.avg)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">Next Scheduled Meeting</h3>
                <Video className="w-4 h-4 text-indigo-600" />
              </div>
              {nextMeeting ? (
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-slate-900">{nextMeeting.title}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatReadableDate(nextMeeting.date)} • {nextMeeting.time}
                  </div>
                  <span className="inline-block text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    Audience: {nextMeeting.audience}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No upcoming meetings.</p>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              {nextMeeting?.meet_link ? (
                <a
                  href={nextMeeting.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  Open Meet Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span />
              )}
              <button
                onClick={() => onNavigate('meetings')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                View All →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Student Overview
  const studentAttendance = state.attendance.filter((a) => a.student_id === user.studentId);
  const presentDays = studentAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late'
  ).length;
  const attendancePct =
    studentAttendance.length > 0 ? Math.round((presentDays / studentAttendance.length) * 100) : 100;

  const studentMarks = state.marks.filter((m) => m.student_id === user.studentId);
  const overallPct =
    studentMarks.length > 0
      ? Math.round(
          studentMarks.reduce((acc, m) => acc + (m.marks_obtained / m.max_marks) * 100, 0) /
            studentMarks.length
        )
      : 0;

  const pendingHomework = state.holidays_notices.filter(
    (n) =>
      n.type === 'homework' &&
      n.event_date >= todayISO &&
      (n.target_class === 'All' || n.target_class === user.classSection)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Welcome, {user.name}</h2>
          <p className="text-sm text-slate-500">
            Roll #{user.rollNo} • Class {user.classSection} • {formatReadableDate(todayISO)}
          </p>
        </div>
        <button
          onClick={() => onNavigate('marks')}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition flex items-center gap-2 self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4" />
          View My Report Card
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Personal Attendance</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">{attendancePct}%</div>
          <p className="mt-1 text-xs text-slate-500">
            {presentDays} of {studentAttendance.length} recorded days
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Overall Score</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">
            {overallPct}%
            <span className="ml-2 text-base font-bold text-indigo-600">
              ({calculateGrade(overallPct)})
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Across {studentMarks.length} graded entries</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Pending Homework</span>
            <Megaphone className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900">{pendingHomework.length}</div>
          <p className="mt-1 text-xs text-slate-500">
            <button
              onClick={() => onNavigate('notices')}
              className="text-indigo-600 font-semibold hover:underline"
            >
              Check homework board →
            </button>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
            <span>Upcoming Holiday</span>
            <PartyPopper className="w-4 h-4 text-purple-600" />
          </div>
          {nextHoliday ? (
            <>
              <div className="mt-3 text-lg font-bold text-slate-900 truncate" title={nextHoliday.title}>
                {nextHoliday.title}
              </div>
              <p className="mt-1 text-xs text-purple-700 font-medium">
                {formatReadableDate(nextHoliday.event_date)} ({daysUntilDate(nextHoliday.event_date)}d left)
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No upcoming holidays.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">Next Scheduled Meeting</h3>
            <Video className="w-4 h-4 text-indigo-600" />
          </div>
          {nextMeeting ? (
            <div className="space-y-3">
              <div className="text-sm font-semibold text-slate-900">{nextMeeting.title}</div>
              <div className="text-xs text-slate-500">
                {formatReadableDate(nextMeeting.date)} at {nextMeeting.time} • {nextMeeting.audience}
              </div>
              {nextMeeting.meet_link && (
                <a
                  href={nextMeeting.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                >
                  Join Online Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No meetings scheduled for your class right now.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-slate-900">Recent Homework &amp; Notices</h3>
            <button
              onClick={() => onNavigate('notices')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5">
            {pendingHomework.slice(0, 3).map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{item.title}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                    Due {formatReadableDate(item.event_date)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{item.details}</p>
              </div>
            ))}
            {pendingHomework.length === 0 && (
              <p className="text-sm text-slate-500">No pending homework assigned.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
