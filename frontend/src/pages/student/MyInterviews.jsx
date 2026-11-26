import { useEffect, useState } from 'react';
import { CalendarDays, List, ExternalLink, MapPin, Clock } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import InterviewCalendar from '../../components/InterviewCalendar';
import { formatDate } from '../../utils/formatters';

const MyInterviews = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list');

  useEffect(() => {
    const loadInterviews = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/interviews/my');
        setInterviews(data.data || []);
      } finally {
        setLoading(false);
      }
    };
    loadInterviews();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading your interview schedule..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">My Interviews</h1>
          <p className="mt-1 text-sm text-slate-600">
            Upcoming and completed interview rounds, meeting links, and results.
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold flex items-center gap-1 ${
              viewMode === 'list' ? 'bg-primary-light text-primary' : 'text-slate-600'
            }`}
          >
            <List className="h-3.5 w-3.5" /> List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold flex items-center gap-1 ${
              viewMode === 'calendar' ? 'bg-primary-light text-primary' : 'text-slate-600'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" /> Calendar
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <InterviewCalendar interviews={interviews} />
      ) : interviews.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No interviews scheduled for you yet.
        </div>
      ) : (
        <div className="space-y-3">
          {interviews.map((item) => {
            const isUrl = item.venueOrLink?.startsWith('http');
            return (
              <div key={item._id} className="card-surface p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary-light px-2 py-0.5 text-xs font-bold text-primary">
                      Round {item.roundNumber}
                    </span>
                    <h3 className="text-base font-bold text-secondary">
                      {item.companyId?.companyName} — {item.jobId?.title}
                    </h3>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {item.roundName} ({item.roundType.toUpperCase()})
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDate(item.scheduledDate)} at {item.scheduledTime} ({item.durationMinutes} min)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {item.mode.toUpperCase()}:{' '}
                      {isUrl ? (
                        <a
                          href={item.venueOrLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                        >
                          Join Meeting <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        item.venueOrLink
                      )}
                    </span>
                  </div>
                  {item.feedback && (
                    <p className="text-xs text-slate-600 pt-1">
                      <strong>Feedback:</strong> {item.feedback}
                    </p>
                  )}
                </div>
                <StatusBadge status={item.result} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyInterviews;

