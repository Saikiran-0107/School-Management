import {
  AttendanceRecord,
  AttendanceStatus,
  ClassSection,
  EXAM_TYPES,
  HolidayNotice,
  MarkRecord,
  Meeting,
  PortalState,
  Student,
  SUBJECTS,
} from '../types';
import { addDaysISO, toISODate } from '../utils/formatters';

const SECTION_CONFIG: { section: ClassSection; startRoll: number; names: string[] }[] = [
  {
    section: '9-A',
    startRoll: 101,
    names: [
      'Aarav Sharma', 'Ananya Verma', 'Rohan Patel', 'Diya Nair', 'Kabir Mehta',
      'Ishita Gupta', 'Vivaan Joshi', 'Meera Iyer', 'Aditya Kulkarni', 'Saanvi Reddy',
      'Arjun Malhotra', 'Kavya Deshmukh', 'Reyansh Kapoor', 'Niharika Singh', 'Pranav Bansal',
      'Tanvi Agarwal', 'Devansh Chatterjee', 'Rhea Bose', 'Siddharth Rao', 'Aditi Menon',
      'Karan Khanna', 'Pooja Mishra', 'Harsh Vardhan', 'Nandini Saxena', 'Yashwant Tiwari',
    ],
  },
  {
    section: '9-B',
    startRoll: 201,
    names: [
      'Vihaan Choudhary', 'Aanya Pillai', 'Shaurya Chauhan', 'Ira Kulkarni', 'Atharv Sengupta',
      'Myra Bhatia', 'Dhruv Trivedi', 'Zoya Siddiqui', 'Lakshya Arora', 'Prisha Shetty',
      'Omkar Gokhale', 'Avni Dubey', 'Nikhil Raj', 'Shruti Hegde', 'Kartikeya Das',
      'Tanya Bedi', 'Manav Sethi', 'Kriti Nambiar', 'Rishabh Jain', 'Sneha Roy',
      'Parth Srivastava', 'Bhavya Kaul', 'Uday Pratap', 'Esha Mahajan', 'Tejaswini Pawar',
    ],
  },
  {
    section: '10-A',
    startRoll: 301,
    names: [
      'Aryan Deshpande', 'Kiara Bhardwaj', 'Samarth Joshi', 'Navya Krishnan', 'Raghavendra Rao',
      'Pallavi Chatterjee', 'Harshit Garg', 'Simran Kaur', 'Nitin Kulkarni', 'Suhani Verma',
      'Kushagra Tiwari', 'Mansi Saxena', 'Pratik Kulkarni', 'Anushka Sen', 'Darshan Patil',
      'Roshni Nair', 'Tushar Mehta', 'Vanya Kapoor', 'Gaurav Bansal', 'Jhanvi Mishra',
      'Chinmay Joshi', 'Radhika Iyer', 'Soham Banerjee', 'Komal Yadav', 'Varun Chauhan',
    ],
  },
  {
    section: '10-B',
    startRoll: 401,
    names: [
      'Siddhant Arora', 'Mehak Malhotra', 'Krishank Reddy', 'Tara Menon', 'Utkarsh Dubey',
      'Nidhi Shetty', 'Aayush Pandey', 'Pari Trivedi', 'Vedant Kulkarni', 'Shreya Bose',
      'Akshay Sood', 'Charvi Jain', 'Devesh Bhatt', 'Lavanya Das', 'Mayank Gupta',
      'Ojaswi Nair', 'Pratham Sharma', 'Riya Ghosh', 'Sarthak Kaul', 'Tanisha Roy',
      'Vishal Hegde', 'Yamini Pillai', 'Zainab Khan', 'Arnav Gokhale', 'Bhumika Patel',
    ],
  },
];

function deterministicScore(seedIndex: number, subjectIdx: number, examIdx: number): number {
  const base = 66 + ((seedIndex * 7 + subjectIdx * 11 + examIdx * 5) % 29);
  const bump = examIdx === 1 ? 2 : examIdx === 2 ? 4 : 0;
  return Math.min(99, Math.max(42, base + bump));
}

export function generateSeedState(): PortalState {
  const now = new Date();
  const todayISO = toISODate(now);

  // 1. Programmatically generate 100 students (25 per section across 9-A, 9-B, 10-A, 10-B)
  const students: Student[] = [];
  SECTION_CONFIG.forEach(({ section, startRoll, names }) => {
    names.forEach((fullName, idx) => {
      const rollNo = startRoll + idx;
      const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
      students.push({
        id: `stu-${rollNo}`,
        roll_no: rollNo,
        full_name: fullName,
        class_section: section,
        parent_phone: `+91 98${String(10000000 + rollNo * 7919).slice(0, 8)}`,
        email: `${slug}.${rollNo}@oakridge.edu`,
      });
    });
  });

  // Ensure Aarav Sharma keeps clean demo email
  if (students[0]) {
    students[0].email = 'aarav.sharma@oakridge.edu';
  }

  // 2. Programmatically generate marks for Unit Test 1 and Midterm across all 5 subjects
  const marks: MarkRecord[] = [];
  const seededExams = EXAM_TYPES.slice(0, 2);

  students.forEach((student, sIdx) => {
    seededExams.forEach((examType, eIdx) => {
      SUBJECTS.forEach((subject, subIdx) => {
        const obtained =
          student.roll_no === 101
            ? [89, 92, 85, 81, 94][subIdx] + eIdx * 2
            : deterministicScore(sIdx, subIdx, eIdx);

        marks.push({
          id: `mrk-${student.roll_no}-${eIdx}-${subIdx}`,
          student_id: student.id,
          subject,
          exam_type: examType,
          marks_obtained: Math.min(100, obtained),
          max_marks: 100,
          updated_at: now.toISOString(),
        });
      });
    });
  });

  // 3. Programmatically generate 10 recent school days of attendance (including today)
  const attendance: AttendanceRecord[] = [];
  for (let dayOffset = -9; dayOffset <= 0; dayOffset++) {
    const dateISO = addDaysISO(now, dayOffset);
    students.forEach((student, idx) => {
      let status: AttendanceStatus = 'Present';
      if (dayOffset === 0) {
        if (idx === 6 || idx === 31 || idx === 58 || idx === 84) status = 'Absent';
        else if (idx === 14 || idx === 67) status = 'Late';
      } else {
        const mod = (idx + Math.abs(dayOffset) * 3) % 23;
        if (mod === 0 && student.roll_no !== 101) status = 'Absent';
        else if (mod === 5) status = 'Late';
      }

      attendance.push({
        id: `att-${student.roll_no}-${dateISO}`,
        student_id: student.id,
        date: dateISO,
        status,
      });
    });
  }

  // 4. Meetings & PTM Scheduler
  const meetings: Meeting[] = [
    {
      id: 'mtg-1',
      title: 'Term-1 Parent-Teacher Meeting (PTM) — Class 9-A',
      date: addDaysISO(now, 2),
      time: '10:30 AM',
      audience: 'Class 9-A',
      meet_link: 'https://meet.google.com/oak-ptm-9a',
    },
    {
      id: 'mtg-2',
      title: 'Board Exam Orientation — Class 10-A & 10-B',
      date: addDaysISO(now, 3),
      time: '11:30 AM',
      audience: 'Class 10-A',
      meet_link: 'https://meet.google.com/oak-board-10',
    },
    {
      id: 'mtg-3',
      title: 'Weekly Faculty Curriculum Sync',
      date: addDaysISO(now, 1),
      time: '03:30 PM',
      audience: 'Teachers',
      meet_link: 'https://meet.google.com/oak-staff-sync',
    },
    {
      id: 'mtg-4',
      title: 'Science Olympiad Doubt Clearing Session',
      date: todayISO,
      time: '04:30 PM',
      audience: 'All',
      meet_link: 'https://meet.google.com/oak-sci-club',
    },
  ];

  // 5. Holidays, Notices & Homework
  const holidays_notices: HolidayNotice[] = [
    {
      id: 'hn-1',
      type: 'holiday',
      title: 'Winter Founders Day Break',
      target_class: 'All',
      event_date: addDaysISO(now, 5),
      end_date: addDaysISO(now, 6),
      details: 'School remains closed for Founders Day celebrations. Classes resume normally afterwards.',
    },
    {
      id: 'hn-2',
      type: 'homework',
      title: 'Math: Quadratic Equations Worksheet (Ex 4.2)',
      target_class: '9-A',
      event_date: addDaysISO(now, 2),
      details: 'Solve questions 1 to 12 in your classwork notebook and submit during morning period.',
    },
    {
      id: 'hn-3',
      type: 'homework',
      title: 'Science: Cell Biology Diagram Lab Record',
      target_class: 'All',
      event_date: addDaysISO(now, 3),
      details: 'Complete labeled diagrams of plant and animal cells in your practical journal.',
    },
    {
      id: 'hn-4',
      type: 'notice',
      title: 'Annual Sports & Science Fair Registrations Open',
      target_class: 'All',
      event_date: addDaysISO(now, 10),
      details: 'Interested students across 9-A, 9-B, 10-A, and 10-B should submit team names to their class teacher by Friday.',
    },
    {
      id: 'hn-5',
      type: 'homework',
      title: 'Computer: SQL Joins Practice Sheet',
      target_class: '10-A',
      event_date: addDaysISO(now, 4),
      details: 'Write queries for the 5 sample student-marks problems in your lab file.',
    },
  ];

  return {
    students,
    marks,
    attendance,
    meetings,
    holidays_notices,
  };
}
