export type ClassSection = '9-A' | '9-B' | '10-A' | '10-B';
export type Subject = 'Math' | 'Science' | 'English' | 'Social Studies' | 'Computer';
export type ExamType = 'Unit Test 1' | 'Midterm' | 'Finals';
export type AttendanceStatus = 'Present' | 'Absent' | 'Late';
export type MeetingAudience =
  | 'All'
  | 'Class 9-A'
  | 'Class 9-B'
  | 'Class 10-A'
  | 'Class 10-B'
  | 'Teachers';
export type NoticeType = 'holiday' | 'notice' | 'homework';
export type TargetClass = 'All' | '9-A' | '9-B' | '10-A' | '10-B';
export type UserRole = 'teacher' | 'student';

export interface Student {
  id: string;
  roll_no: number;
  full_name: string;
  class_section: ClassSection;
  parent_phone: string;
  email: string;
}

export interface MarkRecord {
  id: string;
  student_id: string;
  subject: Subject;
  exam_type: ExamType;
  marks_obtained: number;
  max_marks: number;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
}

export interface Meeting {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  audience: MeetingAudience;
  meet_link: string;
}

export interface HolidayNotice {
  id: string;
  type: NoticeType;
  title: string;
  target_class: TargetClass;
  event_date: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD
  details: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
  rollNo?: number;
  classSection?: ClassSection;
}

export interface PortalState {
  students: Student[];
  marks: MarkRecord[];
  attendance: AttendanceRecord[];
  meetings: Meeting[];
  holidays_notices: HolidayNotice[];
}

export const SUBJECTS: Subject[] = ['Math', 'Science', 'English', 'Social Studies', 'Computer'];
export const EXAM_TYPES: ExamType[] = ['Unit Test 1', 'Midterm', 'Finals'];
export const CLASS_SECTIONS: ClassSection[] = ['9-A', '9-B', '10-A', '10-B'];
