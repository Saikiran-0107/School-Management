import React, { useState } from 'react';
import { Calendar, Clock, ExternalLink, Plus, Trash2, Users, Video } from 'lucide-react';
import { AuthUser, MeetingAudience, PortalState } from '../types';
import { dataService } from '../services/dataService';
import { formatReadableDate, toISODate } from '../utils/formatters';

interface MeetingsModuleProps {
  user: AuthUser;
  state: PortalState;
  onStateChange: (next: PortalState) => void;
}

const AUDIENCE_OPTIONS: MeetingAudience[] = [
  'All',
  'Class 9-A',
  'Class 9-B',
  'Class 10-A',
  'Class 10-B',
  'Teachers',
];

export const MeetingsModule: React.FC<MeetingsModuleProps> = ({
  user,
  state,
  onStateChange,
}) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [time, setTime] = useState('10:30 AM');
  const [audience, setAudience] = useState<MeetingAudience>('All');
  const [meetLink, setMeetLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleMeetings = [...state.meetings]
    .filter((m) => {
      if (user.role === 'teacher') return true;
      return m.audience === 'All' || m.audience === `Class ${user.classSection}`;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleAddMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const created = await dataService.addMeeting({
        title: title.trim(),
        date,
        time: time.trim() || '10:00 AM',
        audience,
        meet_link: meetLink.trim(),
      });
      onStateChange({
        ...state,
        meetings: [...state.meetings, created],
      });
      setTitle('');
      setMeetLink('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await dataService.deleteMeeting(id);
    onStateChange({
      ...state,
      meetings: state.meetings.filter((m) => m.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Meetings &amp; PTM Scheduler</h2>
        <p className="text-sm text-slate-500">
          Parent-Teacher Meetings, Staff Briefings &amp; Online Doubt Clearing Sessions
        </p>
      </div>

      {user.role === 'teacher' && (
        <form
          onSubmit={handleAddMeeting}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Plus className="w-4 h-4 text-indigo-600" />
            Schedule New Meeting / PTM
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Meeting Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Midterm Parent-Teacher Meeting"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Time
              </label>
              <input
                type="text"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="10:30 AM"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Target Group
              </label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as MeetingAudience)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {AUDIENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Google Meet / Zoom Link (Optional)
              </label>
              <input
                type="url"
                value={meetLink}
                onChange={(e) => setMeetLink(e.target.value)}
                placeholder="https://meet.google.com/xxx-yyyy-zzz"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold transition shrink-0"
            >
              {submitting ? 'Scheduling...' : 'Post Meeting'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleMeetings.map((mtg) => (
          <div
            key={mtg.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{mtg.title}</h3>
                </div>
                {user.role === 'teacher' && (
                  <button
                    type="button"
                    onClick={() => handleDelete(mtg.id)}
                    title="Delete meeting"
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatReadableDate(mtg.date)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {mtg.time}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                  <Users className="w-3 h-3" />
                  {mtg.audience}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              {mtg.meet_link ? (
                <a
                  href={mtg.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                >
                  Join Video Link <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">In-person campus meeting</span>
              )}
            </div>
          </div>
        ))}

        {visibleMeetings.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No meetings scheduled right now.
          </div>
        )}
      </div>
    </div>
  );
};
