import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const InterviewCalendar = ({ interviews = [], onSelectInterview }) => {
  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const eventsByDay = useMemo(() => {
    const map = new Map();
    interviews.forEach((item) => {
      const d = new Date(item.scheduledDate);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day).push(item);
      }
    });
    return map;
  }, [interviews, year, month]);

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOffset; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const monthTitle = cursorDate.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="card-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <h3 className="text-sm font-bold text-secondary">{monthTitle}</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month - 1, 1))}
            className="btn-secondary p-1.5"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, month + 1, 1))}
            className="btn-secondary p-1.5"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-600">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-2">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
        {cells.map((day, idx) => {
          const dayEvents = day ? eventsByDay.get(day) || [] : [];
          return (
            <div key={idx} className={`min-h-[96px] p-2 ${day ? 'bg-white' : 'bg-slate-50/50'}`}>
              {day && (
                <>
                  <span className="text-xs font-semibold text-slate-500">{day}</span>
                  <div className="mt-1 space-y-1">
                    {dayEvents.map((ev) => (
                      <button
                        key={ev._id}
                        type="button"
                        onClick={() => onSelectInterview && onSelectInterview(ev)}
                        className="block w-full truncate rounded bg-primary-light px-1.5 py-1 text-left text-[11px] font-semibold text-primary hover:bg-blue-100"
                        title={`${ev.roundName} · ${ev.scheduledTime}`}
                      >
                        {ev.scheduledTime} · {ev.studentId?.personalDetails?.fullName || ev.companyId?.companyName}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InterviewCalendar;

