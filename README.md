# Oakridge Academy — School Management Portal (100-Student Edition)

A lightweight, fast, zero-cost-hosting **School Management Portal** built for small schools and coaching centers managing **~100 students** across **4 class sections (`9-A`, `9-B`, `10-A`, `10-B`)** and faculty.

Designed around **bulk-first teacher workflows** (spreadsheet-style batch marks entry and 1-click daily attendance for 25 students per screen) and **instant local demo mode** (`localStorage`) with a plug-and-play **Supabase** backend for live daily use.

---

## Key Features

- **Quick Login & Role Switcher**
  - Email/password login backed by Supabase Auth (or local demo accounts).
  - 1-click **Test as Teacher** and **Test as Student (Roll #101 - Aarav Sharma)** buttons for instant evaluation.
- **Role-Based Overview Dashboard**
  - **Teacher View:** Total Students (`100`), Today's Attendance count, School Average %, Section-wise snapshots (`9-A`, `9-B`, `10-A`, `10-B`), Next Scheduled Meeting, and Upcoming Holiday card.
  - **Student View:** Personal Attendance %, Overall Score & Grade, Pending Homework count, Next Meeting link, and Upcoming Holiday countdown.
- **Students Directory & Bulk CSV Import (Teachers)**
  - Search/filter all 100+ students by name, roll number, phone, email, or class section.
  - Add individual students, **Bulk Import CSV** from Excel/Google Sheets (`students-100.csv` included), and **Export CSV**.
- **Batch Marks & Printable Report Cards**
  - **Teacher View:** Filter by Class, Subject (`Math`, `Science`, `English`, `Social Studies`, `Computer`), and Exam (`Unit Test 1`, `Midterm`, `Finals`). Enter all 25 students on one screen with keyboard navigation (`Enter` / `↑` / `↓`), auto-calculated `%` and Grade (`A+` to `F`), **Save All Marks**, and **Export CSV**.
  - **Student View:** Subject-wise Report Card with Class Average comparison and **Print Report Card** (`@media print` styling).
- **1-Click Daily Attendance**
  - Select Date and Class (`9-A`–`10-B`). All 25 students default to `Present` with 1-click `Present` / `Absent` / `Late` pills, **Mark All Present**, and **Save Attendance**.
- **Meetings & PTM Scheduler**
  - Schedule Parent-Teacher Meetings (PTMs), Staff Briefings, and Online Classes with target audience filters and Google Meet/Zoom links.
- **Holidays, Homework & Notices Board**
  - Publish holidays (with start/end dates), class homework, and circulars; students get a filterable chronological feed with countdown badges.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React
- **Backend / Auth (Optional Live Mode):** Supabase (`@supabase/supabase-js`) with PostgreSQL + Row Level Security (RLS)
- **Local Demo Storage:** Browser `localStorage` pre-seeded with 100 students, marks, 10 days of attendance, meetings, and notices
- **Exports & Printing:** Native CSV export + CSS `@media print` Report Cards

---

## Project Structure

```text
school-management-portal/
├── schema.sql                  # Supabase tables, constraints, indexes & RLS policies
├── seed-supabase-100.sql       # Optional SQL script to seed 100 students + sample data
├── students-100.csv            # Ready-to-edit 100-student CSV for Bulk Import
├── .env.example                # Supabase environment variables template
├── src/
│   ├── components/
│   │   ├── LoginScreen.tsx
│   │   ├── OverviewDashboard.tsx
│   │   ├── StudentsModule.tsx
│   │   ├── MarksModule.tsx
│   │   ├── AttendanceModule.tsx
│   │   ├── MeetingsModule.tsx
│   │   └── NoticesModule.tsx
│   ├── data/
│   │   └── seed.ts             # Programmatic 100-student seed generator
│   ├── lib/
│   │   └── supabase.ts         # Supabase client initializer
│   ├── services/
│   │   └── dataService.ts      # Unified Local / Supabase data layer
│   ├── utils/
│   │   └── formatters.ts       # Grade calculator, date helpers & CSV export
│   ├── App.tsx
│   ├── types.ts
│   └── index.css               # Tailwind CSS + @media print rules
└── package.json
```

---

