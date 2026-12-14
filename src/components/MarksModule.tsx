import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Printer, Save } from 'lucide-react';
import {
  AuthUser,
  CLASS_SECTIONS,
  ClassSection,
  EXAM_TYPES,
  ExamType,
  PortalState,
  SUBJECTS,
  Subject,
} from '../types';
import { dataService } from '../services/dataService';
import { calculateGrade, downloadCSV, getGradeBadgeStyle } from '../utils/formatters';

interface MarksModuleProps {
  user: AuthUser;
  state: PortalState;
  onStateChange: (next: PortalState) => void;
}

export const MarksModule: React.FC<MarksModuleProps> = ({ user, state, onStateChange }) => {
  const [selectedClass, setSelectedClass] = useState<ClassSection>(user.classSection || '9-A');
  const [selectedSubject, setSelectedSubject] = useState<Subject>('Math');
  const [selectedExam, setSelectedExam] = useState<ExamType>('Midterm');
  const [maxMarks, setMaxMarks] = useState<number>(100);
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const classStudents = useMemo(
    () =>
      state.students
        .filter((s) => s.class_section === selectedClass)
        .sort((a, b) => a.roll_no - b.roll_no),
    [state.students, selectedClass]
  );

  // Sync draft inputs whenever filter or underlying marks change
  useEffect(() => {
    const nextDraft: Record<string, string> = {};
    let detectedMax = 100;

    for (const student of classStudents) {
      const record = state.marks.find(
        (m) =>
          m.student_id === student.id &&
          m.subject === selectedSubject &&
          m.exam_type === selectedExam
      );
      if (record) {
        nextDraft[student.id] = String(record.marks_obtained);
        detectedMax = record.max_marks;
      } else {
        nextDraft[student.id] = '';
      }
    }

    setMaxMarks(detectedMax);
    setDraftScores(nextDraft);
    setSavedBanner('');
  }, [classStudents, state.marks, selectedSubject, selectedExam]);

  const handleSaveAll = async () => {
    setSaving(true);
    setSavedBanner('');
    try {
      const entries = classStudents
        .filter((s) => draftScores[s.id] !== undefined && draftScores[s.id].trim() !== '')
        .map((s) => {
          const parsed = Number(draftScores[s.id]);
          const clamped = Number.isFinite(parsed)
            ? Math.min(maxMarks, Math.max(0, parsed))
            : 0;
          return {
            student_id: s.id,
            marks_obtained: clamped,
          };
        });

      const updatedMarks = await dataService.upsertBatchMarks(
        selectedSubject,
        selectedExam,
        maxMarks,
        entries
      );

      // In Supabase mode upsert returns modified rows; merge cleanly or re-fetch
      if (dataService.getMode() === 'supabase') {
        const refreshed = await dataService.fetchPortalState();
        onStateChange(refreshed);
      } else {
        onStateChange({ ...state, marks: updatedMarks });
      }

      setSavedBanner(
        `Saved ${entries.length} marks for Class ${selectedClass} • ${selectedSubject} (${selectedExam}).`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Roll No',
      'Student Name',
      'Class',
      'Subject',
      'Exam',
      'Marks Obtained',
      'Max Marks',
      'Percentage',
      'Grade',
    ];
    const rows = classStudents.map((s) => {
      const val = draftScores[s.id]?.trim();
      const num = val ? Number(val) : 0;
      const pct = val ? Math.round((num / maxMarks) * 100) : 0;
      return [
        s.roll_no,
        s.full_name,
        s.class_section,
        selectedSubject,
        selectedExam,
        val || '-',
        maxMarks,
        val ? `${pct}%` : '-',
        val ? calculateGrade(pct) : '-',
      ];
    });
    downloadCSV(
      `marks-${selectedClass}-${selectedSubject}-${selectedExam}.csv`
        .toLowerCase()
        .replace(/\s+/g, '-'),
      headers,
      rows
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      inputRefs.current[rowIndex + 1]?.focus();
      inputRefs.current[rowIndex + 1]?.select();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      inputRefs.current[rowIndex - 1]?.focus();
      inputRefs.current[rowIndex - 1]?.select();
    }
  };

  // ============================================================================
  // TEACHER BATCH ENTRY VIEW
  // ============================================================================
  if (user.role === 'teacher') {
    const numericEntries = classStudents
      .map((s) => Number(draftScores[s.id]))
      .filter((_, idx) => (draftScores[classStudents[idx].id] || '').trim() !== '');
    const classAvg =
      numericEntries.length > 0
        ? Math.round(
            (numericEntries.reduce((a, b) => a + b, 0) / numericEntries.length / maxMarks) * 100
          )
        : 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Batch Marks Entry</h2>
            <p className="text-sm text-slate-500">
              Spreadsheet-style entry for all 25 students in a class • Press Enter/↓ to jump rows
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save All Marks'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Class / Section
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value as ClassSection)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CLASS_SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Class {sec} (25 Students)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value as Subject)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUBJECTS.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Exam
            </label>
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value as ExamType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {EXAM_TYPES.map((exam) => (
                <option key={exam} value={exam}>
                  {exam}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Max Marks
            </label>
            <input
              type="number"
              min={10}
              max={500}
              value={maxMarks}
              onChange={(e) => setMaxMarks(Math.max(10, Number(e.target.value) || 100))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {savedBanner && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            <Check className="w-4 h-4 text-emerald-600" />
            {savedBanner}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>
              Showing {classStudents.length} Students • Class {selectedClass} • {selectedSubject} ({selectedExam})
            </span>
            <span>
              Entered: {numericEntries.length}/{classStudents.length} • Class Average: {classAvg}% ({calculateGrade(classAvg)})
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-4 font-semibold">Roll #</th>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold w-44">Marks (Out of {maxMarks})</th>
                  <th className="py-3 px-4 font-semibold">Percentage</th>
                  <th className="py-3 px-4 font-semibold">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {classStudents.map((student, idx) => {
                  const rawVal = draftScores[student.id] ?? '';
                  const hasScore = rawVal.trim() !== '';
                  const numScore = hasScore ? Number(rawVal) : 0;
                  const pct = hasScore ? Math.round((numScore / maxMarks) * 100) : null;
                  const grade = pct !== null ? calculateGrade(pct) : '-';

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-600">
                        #{student.roll_no}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {student.full_name}
                      </td>
                      <td className="py-2 px-4">
                        <input
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type="number"
                          min={0}
                          max={maxMarks}
                          step="1"
                          value={rawVal}
                          placeholder="—"
                          onKeyDown={(e) => handleKeyDown(e, idx)}
                          onChange={(e) =>
                            setDraftScores((prev) => ({
                              ...prev,
                              [student.id]: e.target.value,
                            }))
                          }
                          className="w-28 px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-700">
                        {pct !== null ? `${pct}%` : '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        {pct !== null ? (
                          <span
                            className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${getGradeBadgeStyle(
                              grade
                            )}`}
                          >
                            {grade}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">Pending</span>
                        )}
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
  // STUDENT REPORT CARD VIEW (Printable via @media print)
  // ============================================================================
  const classPeerIds = new Set(
    state.students
      .filter((s) => s.class_section === user.classSection)
      .map((s) => s.id)
  );

  const reportRows = SUBJECTS.map((subject) => {
    const myMark = state.marks.find(
      (m) =>
        m.student_id === user.studentId &&
        m.subject === subject &&
        m.exam_type === selectedExam
    );

    const peerMarks = state.marks.filter(
      (m) =>
        classPeerIds.has(m.student_id) &&
        m.subject === subject &&
        m.exam_type === selectedExam
    );

    const classAvg =
      peerMarks.length > 0
        ? Math.round(
            peerMarks.reduce((acc, m) => acc + (m.marks_obtained / m.max_marks) * 100, 0) /
              peerMarks.length
          )
        : null;

    const myPct = myMark ? Math.round((myMark.marks_obtained / myMark.max_marks) * 100) : null;

    return {
      subject,
      obtained: myMark?.marks_obtained ?? null,
      max: myMark?.max_marks ?? 100,
      pct: myPct,
      grade: myPct !== null ? calculateGrade(myPct) : '-',
      classAvg,
    };
  });

  const gradedRows = reportRows.filter((r) => r.pct !== null);
  const totalObtained = gradedRows.reduce((acc, r) => acc + (r.obtained || 0), 0);
  const totalMax = gradedRows.reduce((acc, r) => acc + r.max, 0);
  const overallPct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
  const overallGrade = gradedRows.length > 0 ? calculateGrade(overallPct) : '-';

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Student Report Card</h2>
          <p className="text-sm text-slate-500">
            View subject marks, class average comparison &amp; print official scorecard
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value as ExamType)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {EXAM_TYPES.map((exam) => (
              <option key={exam} value={exam}>
                {exam}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Print Report Card
          </button>
        </div>
      </div>

      <div className="print-only-card bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Oakridge Academy • Official Progress Report
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-1">{user.name}</h3>
            <p className="text-sm text-slate-600">
              Roll #{user.rollNo} • Class {user.classSection} • Examination: <span className="font-semibold">{selectedExam}</span>
            </p>
          </div>
          <div className="text-left sm:text-right bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
            <div className="text-xs uppercase font-semibold text-slate-500">Overall Result</div>
            <div className="text-2xl font-extrabold text-slate-900">
              {gradedRows.length > 0 ? `${overallPct}% (${overallGrade})` : 'Pending'}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-semibold">Subject</th>
                <th className="py-3 px-4 font-semibold">Marks Obtained</th>
                <th className="py-3 px-4 font-semibold">Max Marks</th>
                <th className="py-3 px-4 font-semibold">Class {user.classSection} Avg</th>
                <th className="py-3 px-4 font-semibold">Percentage</th>
                <th className="py-3 px-4 font-semibold">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {reportRows.map((row) => {
                const diff =
                  row.pct !== null && row.classAvg !== null ? row.pct - row.classAvg : null;

                return (
                  <tr key={row.subject}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.subject}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {row.obtained !== null ? row.obtained : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{row.max}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {row.classAvg !== null ? (
                        <span>
                          {row.classAvg}%{' '}
                          {diff !== null && (
                            <span
                              className={`text-xs font-semibold ml-1 ${
                                diff >= 0 ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              ({diff >= 0 ? `+${diff}%` : `${diff}%`})
                            </span>
                          )}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {row.pct !== null ? `${row.pct}%` : 'Pending'}
                    </td>
                    <td className="py-3 px-4">
                      {row.pct !== null ? (
                        <span
                          className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${getGradeBadgeStyle(
                            row.grade
                          )}`}
                        >
                          {row.grade}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {gradedRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-sm">
                  <td className="py-3 px-4 text-slate-900">Total</td>
                  <td className="py-3 px-4 text-slate-900">{totalObtained}</td>
                  <td className="py-3 px-4 text-slate-600">{totalMax}</td>
                  <td className="py-3 px-4 text-slate-500">—</td>
                  <td className="py-3 px-4 text-slate-900">{overallPct}%</td>
                  <td className="py-3 px-4 text-indigo-700">{overallGrade}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
