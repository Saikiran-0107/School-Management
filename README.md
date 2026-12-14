# Oakridge Academy — School Management Portal (100 Students)

Lightweight, zero-cost-hosting School Management Portal built with **React + Vite + TypeScript + Tailwind CSS + Lucide React**, ready for **daily live use across 100+ students** (4 sections: `9-A`, `9-B`, `10-A`, `10-B`) using **Supabase (Database + Auth)** and **Vercel / Netlify (Live Web Hosting)**.

## Features
- **100-Student Directory & CSV Bulk Import:** Search, add, edit, export, or bulk-import all 100 real students from Excel/CSV in one click.
- **Quick Login & Role Switcher:** Email/password sign-in + 1-click **Test as Teacher** and **Test as Student (Roll #101 - Aarav Sharma)** in Local Demo Mode.
- **Overview Dashboard:** Role-tailored KPIs (Total Students, Today's Attendance, Section Averages, Next Meeting, Upcoming Holiday).
- **Batch Marks & Printable Report Card:** Spreadsheet-style entry for 25 students/screen, keyboard navigation, auto `%` & Grade, **Export CSV**, and **Print Report Card**.
- **1-Click Daily Attendance:** Defaults to `Present` with 1-click toggles and **Save Attendance**.
- **Meetings & PTM Scheduler + Holidays & Notices Board.**

## Run Locally in VS Code
```powershell
cd C:\Users\saiki\.gemini\antigravity\scratch\school-management-portal
npm run dev
```

## Take It Live for Free (Daily Use on Phone & Laptop)
1. **Database & Auth (Supabase Free Tier):**
   - Create a project at https://supabase.com.
   - Open **SQL Editor**, paste [schema.sql](./schema.sql), and click **Run**.
   - In **Authentication → Users**, add your Teacher account and set User Metadata to `{"role": "teacher", "full_name": "Your Name"}`.
   - Copy **Project URL** and **anon public key** from **Project Settings → API**.
2. **Import Your Real 100 Students:**
   - Log in as Teacher → open the **Students** tab → click **Bulk Import CSV** to upload your real 100-student CSV.
3. **Host Live Website (Vercel Free Tier):**
   - Push this folder to a GitHub repo (`.env` is gitignored).
   - Import the repo at https://vercel.com, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**, and click **Deploy**.
   - You get a live `https://your-school.vercel.app` link usable daily from any device!
