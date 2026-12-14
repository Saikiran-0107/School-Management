import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, Upload, Users } from 'lucide-react';
import { CLASS_SECTIONS, ClassSection, PortalState, Student } from '../types';
import { dataService } from '../services/dataService';
import { downloadCSV } from '../utils/formatters';

interface StudentsModuleProps {
  state: PortalState;
  onStateChange: (next: PortalState) => void;
}

export const StudentsModule: React.FC<StudentsModuleProps> = ({ state, onStateChange }) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<'All' | ClassSection>('All');
  const [showImport, setShowImport] = useState(false);

  // Single add form state
  const [rollNo, setRollNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [classSection, setClassSection] = useState<ClassSection>('9-A');
  const [parentPhone, setParentPhone] = useState('');
  const [email, setEmail] = useState('');

  // Bulk CSV paste state
  const [csvText, setCsvText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.students]
      .filter((s) => {
        if (classFilter !== 'All' && s.class_section !== classFilter) return false;
        if (!q) return true;
        return (
          s.full_name.toLowerCase().includes(q) ||
          String(s.roll_no).includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.parent_phone.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.roll_no - b.roll_no);
  }, [state.students, search, classFilter]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const parsedRoll = Number(rollNo);
    if (!Number.isInteger(parsedRoll) || parsedRoll <= 0) {
      setErrorMsg('Please enter a valid positive Roll Number.');
      return;
    }

    setBusy(true);
    try {
      const created = await dataService.addStudent({
        roll_no: parsedRoll,
        full_name: fullName.trim(),
        class_section: classSection,
        parent_phone: parentPhone.trim(),
        email: email.trim().toLowerCase(),
      });
      const updated = [...state.students, created].sort((a, b) => a.roll_no - b.roll_no);
      onStateChange({ ...state, students: updated });
      setRollNo('');
      setFullName('');
      setParentPhone('');
      setEmail('');
      setStatusMsg(`Added ${created.full_name} (Roll #${created.roll_no}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add student');
    } finally {
      setBusy(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleBulkImport = async () => {
    setErrorMsg('');
    setStatusMsg('');
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setErrorMsg('Paste CSV rows or choose a .csv file first.');
      return;
    }

    const parsed: Omit<Student, 'id'>[] = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
      // Skip header row
      if (i === 0 && /roll/i.test(cols[0])) continue;
      if (cols.length < 4) {
        setErrorMsg(`Row ${i + 1} needs at least: roll_no, full_name, class_section, parent_phone`);
        return;
      }

      const rNo = Number(cols[0]);
      const section = cols[2] as ClassSection;
      if (!Number.isInteger(rNo) || !CLASS_SECTIONS.includes(section)) {
        setErrorMsg(
          `Row ${i + 1}: invalid Roll # ("${cols[0]}") or Class ("${cols[2]}"). Use 9-A, 9-B, 10-A, or 10-B.`
        );
        return;
      }

      const name = cols[1];
      const phone = cols[3];
      const stuEmail =
        cols[4] ||
        `${name.toLowerCase().replace(/[^a-z]+/g, '.')}.${rNo}@oakridge.edu`;

      parsed.push({
        roll_no: rNo,
        full_name: name,
        class_section: section,
        parent_phone: phone,
        email: stuEmail,
      });
    }

    if (parsed.length === 0) {
      setErrorMsg('No valid student rows found.');
      return;
    }

    setBusy(true);
    try {
      const updatedStudents = await dataService.bulkUpsertStudents(parsed);
      onStateChange({ ...state, students: updatedStudents });
      setStatusMsg(`Imported/updated ${parsed.length} students successfully.`);
      setCsvText('');
      setShowImport(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bulk import failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (student: Student) => {
    await dataService.deleteStudent(student.id);
    onStateChange({
      ...state,
      students: state.students.filter((s) => s.id !== student.id),
      marks: state.marks.filter((m) => m.student_id !== student.id),
      attendance: state.attendance.filter((a) => a.student_id !== student.id),
    });
  };

  const handleExportStudents = () => {
    downloadCSV(
      'students-directory.csv',
      ['roll_no', 'full_name', 'class_section', 'parent_phone', 'email'],
      filteredStudents.map((s) => [
        s.roll_no,
        s.full_name,
        s.class_section,
        s.parent_phone,
        s.email,
      ])
    );
  };

  const handleDownloadTemplate = () => {
    downloadCSV(
      'students-import-template.csv',
      ['roll_no', 'full_name', 'class_section', 'parent_phone', 'email'],
      [
        [101, 'Aarav Sharma', '9-A', '+91 9811112222', 'aarav.sharma@oakridge.edu'],
        [201, 'Vihaan Choudhary', '9-B', '+91 9822223333', 'vihaan.201@oakridge.edu'],
      ]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Students Directory ({state.students.length})</h2>
          <p className="text-sm text-slate-500">
            Manage your real 100+ students — add individually or bulk import from Excel/CSV
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Bulk Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportStudents}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {showImport && (
        <div className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Bulk Import 100 Students from CSV</h3>
              <p className="text-xs text-slate-500">
                Format: <code>roll_no,full_name,class_section,parent_phone,email</code> (classes: 9-A, 9-B, 10-A, 10-B)
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Download Sample CSV Template
            </button>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileUpload}
            className="block text-xs text-slate-600"
          />

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`roll_no,full_name,class_section,parent_phone,email\n101,Aarav Sharma,9-A,+91 9811112222,aarav@school.edu`}
            className="w-full p-3 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleBulkImport}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {busy ? 'Importing...' : 'Import Students'}
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleAddStudent}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Plus className="w-4 h-4 text-indigo-600" />
          Add Student
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Roll #
            </label>
            <input
              type="number"
              required
              min={1}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="126"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Student full name"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Class
            </label>
            <select
              value={classSection}
              onChange={(e) => setClassSection(e.target.value as ClassSection)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CLASS_SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Class {sec}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Parent Phone
            </label>
            <input
              type="text"
              required
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@school.edu"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            Add Student
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, roll #, phone, email..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Users className="w-4 h-4 text-slate-400" />
            {(['All', ...CLASS_SECTIONS] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setClassFilter(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  classFilter === sec
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sec === 'All' ? `All (${state.students.length})` : sec}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Roll #</th>
                <th className="py-3 px-4 font-semibold">Full Name</th>
                <th className="py-3 px-4 font-semibold">Class</th>
                <th className="py-3 px-4 font-semibold">Parent Phone</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-600">
                    #{s.roll_no}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{s.full_name}</td>
                  <td className="py-2.5 px-4">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {s.class_section}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{s.parent_phone}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-500">{s.email}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      title="Delete student"
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No matching students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
