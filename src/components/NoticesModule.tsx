import React, { useState } from 'react';
import { BookMarked, Calendar, Megaphone, PartyPopper, Plus, Trash2 } from 'lucide-react';
import { AuthUser, NoticeType, PortalState, TargetClass } from '../types';
import { dataService } from '../services/dataService';
import { daysUntilDate, formatReadableDate, toISODate } from '../utils/formatters';

interface NoticesModuleProps {
  user: AuthUser;
  state: PortalState;
  onStateChange: (next: PortalState) => void;
}

type FilterTab = 'all' | NoticeType;

export const NoticesModule: React.FC<NoticesModuleProps> = ({
  user,
  state,
  onStateChange,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [type, setType] = useState<NoticeType>('holiday');
  const [title, setTitle] = useState('');
  const [targetClass, setTargetClass] = useState<TargetClass>('All');
  const [eventDate, setEventDate] = useState(toISODate(new Date()));
  const [endDate, setEndDate] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleItems = [...state.holidays_notices]
    .filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (user.role === 'student') {
        return item.target_class === 'All' || item.target_class === user.classSection;
      }
      return true;
    })
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  const handleAddNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const created = await dataService.addNotice({
        type,
        title: title.trim(),
        target_class: targetClass,
        event_date: eventDate,
        end_date: type === 'holiday' && endDate ? endDate : undefined,
        details: details.trim(),
      });
      onStateChange({
        ...state,
        holidays_notices: [...state.holidays_notices, created],
      });
      setTitle('');
      setEndDate('');
      setDetails('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await dataService.deleteNotice(id);
    onStateChange({
      ...state,
      holidays_notices: state.holidays_notices.filter((n) => n.id !== id),
    });
  };

  const renderCountdownBadge = (isoDate: string, itemType: NoticeType) => {
    const diff = daysUntilDate(isoDate);
    if (diff < 0) {
      return (
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
          Past
        </span>
      );
    }
    if (diff === 0) {
      return (
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
          Today
        </span>
      );
    }
    const label = itemType === 'homework' ? `Due in ${diff}d` : `In ${diff} day${diff === 1 ? '' : 's'}`;
    return (
      <span
        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
          itemType === 'holiday'
            ? 'bg-purple-100 text-purple-800'
            : itemType === 'homework'
              ? 'bg-amber-100 text-amber-800'
              : 'bg-blue-100 text-blue-800'
        }`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Holidays, Homework &amp; Notices</h2>
          <p className="text-sm text-slate-500">
            School calendar breaks, circulars, and daily class homework feed
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 gap-1 self-start">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'holiday', label: 'Holidays' },
              { key: 'homework', label: 'Homework' },
              { key: 'notice', label: 'Notices' },
            ] as { key: FilterTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {user.role === 'teacher' && (
        <form
          onSubmit={handleAddNotice}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Plus className="w-4 h-4 text-indigo-600" />
            Post Holiday, Notice, or Homework
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Category
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as NoticeType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="holiday">Holiday</option>
                <option value="homework">Homework</option>
                <option value="notice">Notice / Circular</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === 'holiday'
                    ? 'e.g., Republic Day Holiday'
                    : type === 'homework'
                      ? 'e.g., Math Ex 5.1 Questions 1-8'
                      : 'e.g., Uniform Inspection Notice'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Target Class
              </label>
              <select
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value as TargetClass)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="All">All Classes</option>
                <option value="9-A">Class 9-A</option>
                <option value="9-B">Class 9-B</option>
                <option value="10-A">Class 10-A</option>
                <option value="10-B">Class 10-B</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                {type === 'holiday' ? 'Start Date' : type === 'homework' ? 'Due Date' : 'Event Date'}
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            {type === 'holiday' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                  End Date (Optional)
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={eventDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div className={type === 'holiday' ? 'sm:col-span-2' : 'sm:col-span-3'}>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Details / Note
              </label>
              <input
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Add instructions or note for students and parents..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {submitting ? 'Posting...' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {visibleItems.map((item) => {
          const Icon =
            item.type === 'holiday'
              ? PartyPopper
              : item.type === 'homework'
                ? BookMarked
                : Megaphone;

          const iconColor =
            item.type === 'holiday'
              ? 'bg-purple-50 text-purple-600'
              : item.type === 'homework'
                ? 'bg-amber-50 text-amber-600'
                : 'bg-blue-50 text-blue-600';

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    {renderCountdownBadge(item.event_date, item.type)}
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {item.target_class === 'All' ? 'All Classes' : `Class ${item.target_class}`}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatReadableDate(item.event_date)}
                    {item.end_date ? ` → ${formatReadableDate(item.end_date)}` : ''}
                  </div>
                  {item.details && <p className="text-sm text-slate-600 pt-1">{item.details}</p>}
                </div>
              </div>

              {user.role === 'teacher' && (
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  title="Delete entry"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}

        {visibleItems.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No items match this filter yet.
          </div>
        )}
      </div>
    </div>
  );
};
