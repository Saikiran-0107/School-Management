import { generateSeedState } from '../data/seed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  AttendanceRecord,
  AttendanceStatus,
  AuthUser,
  ExamType,
  HolidayNotice,
  MarkRecord,
  Meeting,
  PortalState,
  Student,
  Subject,
} from '../types';

const STORAGE_KEY = 'oakridge_school_portal_v2_100';
const AUTH_STORAGE_KEY = 'oakridge_school_portal_auth_v1';

function loadLocalState(): PortalState {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as PortalState;
      if (parsed.students && parsed.students.length > 0) {
        return parsed;
      }
    } catch {
      // Fall through to re-seed if corrupted
    }
  }
  const seeded = generateSeedState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveLocalState(state: PortalState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const dataService = {
  getMode(): 'supabase' | 'local' {
    return isSupabaseConfigured ? 'supabase' : 'local';
  },

  resetLocalDemoData(): PortalState {
    const fresh = generateSeedState();
    saveLocalState(fresh);
    return fresh;
  },

  getSavedAuthUser(): AuthUser | null {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },

  saveAuthUser(user: AuthUser | null): void {
    if (!user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
  },

  async signIn(email: string, password: string): Promise<AuthUser> {
    const normalizedEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid credentials');
      }

      const role = data.user.user_metadata?.role === 'teacher' ? 'teacher' : 'student';
      if (role === 'teacher') {
        return {
          id: data.user.id,
          name: (data.user.user_metadata?.full_name as string) || 'Faculty Member',
          email: data.user.email || normalizedEmail,
          role: 'teacher',
        };
      }

      const { data: studentRow } = await supabase
        .from('students')
        .select('*')
        .eq('email', normalizedEmail)
        .maybeSingle();

      return {
        id: data.user.id,
        name: studentRow?.full_name || 'Student',
        email: normalizedEmail,
        role: 'student',
        studentId: studentRow?.id,
        rollNo: studentRow?.roll_no,
        classSection: studentRow?.class_section,
      };
    }

    if (!password || password.trim().length < 3) {
      throw new Error('Please enter a password (any 3+ characters in Demo Mode).');
    }

    if (normalizedEmail === 'teacher@oakridge.edu') {
      return {
        id: 'teacher-demo-1',
        name: 'Prof. Kavita Rao',
        email: 'teacher@oakridge.edu',
        role: 'teacher',
      };
    }

    const state = loadLocalState();
    const matchedStudent = state.students.find((s) => s.email.toLowerCase() === normalizedEmail);
    if (matchedStudent) {
      return {
        id: matchedStudent.id,
        name: matchedStudent.full_name,
        email: matchedStudent.email,
        role: 'student',
        studentId: matchedStudent.id,
        rollNo: matchedStudent.roll_no,
        classSection: matchedStudent.class_section,
      };
    }

    throw new Error(
      'Demo account not found. Try teacher@oakridge.edu, aarav.sharma@oakridge.edu, or click a 1-Click Test button below.'
    );
  },

  async signOut(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    this.saveAuthUser(null);
  },

  async fetchPortalState(): Promise<PortalState> {
    if (isSupabaseConfigured && supabase) {
      const [studentsRes, marksRes, attendanceRes, meetingsRes, noticesRes] = await Promise.all([
        supabase.from('students').select('*').order('roll_no', { ascending: true }),
        supabase.from('marks').select('*'),
        supabase.from('attendance').select('*'),
        supabase.from('meetings').select('*').order('date', { ascending: true }),
        supabase.from('holidays_notices').select('*').order('event_date', { ascending: true }),
      ]);

      if (studentsRes.error) throw studentsRes.error;
      if (marksRes.error) throw marksRes.error;
      if (attendanceRes.error) throw attendanceRes.error;
      if (meetingsRes.error) throw meetingsRes.error;
      if (noticesRes.error) throw noticesRes.error;

      return {
        students: studentsRes.data || [],
        marks: marksRes.data || [],
        attendance: attendanceRes.data || [],
        meetings: meetingsRes.data || [],
        holidays_notices: noticesRes.data || [],
      };
    }

    return loadLocalState();
  },

  async addStudent(student: Omit<Student, 'id'>): Promise<Student> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .insert(student)
        .select('*')
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalState();
    if (state.students.some((s) => s.roll_no === student.roll_no)) {
      throw new Error(`Roll #${student.roll_no} already exists.`);
    }
    if (state.students.some((s) => s.email.toLowerCase() === student.email.toLowerCase())) {
      throw new Error(`Email ${student.email} already exists.`);
    }

    const created: Student = {
      id: `stu-${student.roll_no}-${Date.now()}`,
      ...student,
    };
    state.students.push(created);
    state.students.sort((a, b) => a.roll_no - b.roll_no);
    saveLocalState(state);
    return created;
  },

  async bulkUpsertStudents(entries: Omit<Student, 'id'>[]): Promise<Student[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('students')
        .upsert(entries, { onConflict: 'roll_no' })
        .select('*')
        .order('roll_no', { ascending: true });
      if (error) throw error;
      return data || [];
    }

    const state = loadLocalState();
    for (const entry of entries) {
      const idx = state.students.findIndex((s) => s.roll_no === entry.roll_no);
      if (idx >= 0) {
        state.students[idx] = { ...state.students[idx], ...entry };
      } else {
        state.students.push({
          id: `stu-${entry.roll_no}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...entry,
        });
      }
    }
    state.students.sort((a, b) => a.roll_no - b.roll_no);
    saveLocalState(state);
    return state.students;
  },

  async deleteStudent(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;
      return;
    }

    const state = loadLocalState();
    state.students = state.students.filter((s) => s.id !== id);
    state.marks = state.marks.filter((m) => m.student_id !== id);
    state.attendance = state.attendance.filter((a) => a.student_id !== id);
    saveLocalState(state);
  },

  async upsertBatchMarks(
    subject: Subject,
    examType: ExamType,
    maxMarks: number,
    entries: { student_id: string; marks_obtained: number }[]
  ): Promise<MarkRecord[]> {
    const nowISO = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const payload = entries.map((e) => ({
        student_id: e.student_id,
        subject,
        exam_type: examType,
        marks_obtained: e.marks_obtained,
        max_marks: maxMarks,
        updated_at: nowISO,
      }));

      const { data, error } = await supabase
        .from('marks')
        .upsert(payload, { onConflict: 'student_id,subject,exam_type' })
        .select('*');

      if (error) throw error;
      return data || [];
    }

    const state = loadLocalState();
    for (const entry of entries) {
      const existingIdx = state.marks.findIndex(
        (m) =>
          m.student_id === entry.student_id &&
          m.subject === subject &&
          m.exam_type === examType
      );

      if (existingIdx >= 0) {
        state.marks[existingIdx] = {
          ...state.marks[existingIdx],
          marks_obtained: entry.marks_obtained,
          max_marks: maxMarks,
          updated_at: nowISO,
        };
      } else {
        state.marks.push({
          id: `mrk-${entry.student_id}-${subject}-${examType}-${Date.now()}`,
          student_id: entry.student_id,
          subject,
          exam_type: examType,
          marks_obtained: entry.marks_obtained,
          max_marks: maxMarks,
          updated_at: nowISO,
        });
      }
    }

    saveLocalState(state);
    return state.marks;
  },

  async upsertBatchAttendance(
    date: string,
    entries: { student_id: string; status: AttendanceStatus }[]
  ): Promise<AttendanceRecord[]> {
    if (isSupabaseConfigured && supabase) {
      const payload = entries.map((e) => ({
        student_id: e.student_id,
        date,
        status: e.status,
      }));

      const { data, error } = await supabase
        .from('attendance')
        .upsert(payload, { onConflict: 'student_id,date' })
        .select('*');

      if (error) throw error;
      return data || [];
    }

    const state = loadLocalState();
    for (const entry of entries) {
      const existingIdx = state.attendance.findIndex(
        (a) => a.student_id === entry.student_id && a.date === date
      );

      if (existingIdx >= 0) {
        state.attendance[existingIdx] = {
          ...state.attendance[existingIdx],
          status: entry.status,
        };
      } else {
        state.attendance.push({
          id: `att-${entry.student_id}-${date}`,
          student_id: entry.student_id,
          date,
          status: entry.status,
        });
      }
    }

    saveLocalState(state);
    return state.attendance;
  },

  async addMeeting(meeting: Omit<Meeting, 'id'>): Promise<Meeting> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.from('meetings').insert(meeting).select('*').single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalState();
    const created: Meeting = { id: `mtg-${Date.now()}`, ...meeting };
    state.meetings.push(created);
    saveLocalState(state);
    return created;
  },

  async deleteMeeting(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('meetings').delete().eq('id', id);
      if (error) throw error;
      return;
    }

    const state = loadLocalState();
    state.meetings = state.meetings.filter((m) => m.id !== id);
    saveLocalState(state);
  },

  async addNotice(notice: Omit<HolidayNotice, 'id'>): Promise<HolidayNotice> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('holidays_notices')
        .insert(notice)
        .select('*')
        .single();
      if (error) throw error;
      return data;
    }

    const state = loadLocalState();
    const created: HolidayNotice = { id: `hn-${Date.now()}`, ...notice };
    state.holidays_notices.push(created);
    saveLocalState(state);
    return created;
  },

  async deleteNotice(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('holidays_notices').delete().eq('id', id);
      if (error) throw error;
      return;
    }

    const state = loadLocalState();
    state.holidays_notices = state.holidays_notices.filter((n) => n.id !== id);
    saveLocalState(state);
  },
};
