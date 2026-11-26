import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  FileCheck2,
  Clock,
  Sparkles,
  CalendarClock,
  Award,
  Megaphone,
  FileText
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const StudentDashboard = () => {
  const { user, profile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [analyticsRes, announcementsRes] = await Promise.all([
          api.get('/analytics/student'),
          api.get('/announcements?limit=5')
        ]);
        setAnalytics(analyticsRes.data.data);
        setAnnouncements(announcementsRes.data.data || []);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading your placement portal..." />;
  }

  const ov = analytics?.overview || {};
  const readiness = analytics?.readiness || null;
  const placementHistory = analytics?.placementHistory || [];
  const completion = ov.profileCompletion ?? profile?.profileCompletion ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Student Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, <strong>{user?.name}</strong> ·{' '}
            {profile?.academicDetails?.department} ({profile?.academicDetails?.rollNumber})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={profile?.placementStatus || 'unplaced'} />
          <Link to="/student/profile" className="btn-secondary">
            Edit Profile
          </Link>
          <Link to="/student/resume" className="btn-primary">
            <FileText className="h-4 w-4" /> Resume
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-secondary">Profile Completion</h2>
              <p className="text-xs text-slate-500">
                Complete your academic details, projects, skills, and upload your PDF resume before applying.
              </p>
            </div>
            <span className="text-lg font-bold text-primary">{completion}%</span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-secondary">
              Placement Readiness: {readiness?.totalScore ?? 0}/100 ({readiness?.band || 'Developing'})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {readiness?.disclaimer || 'Indicator based on recorded metrics — not a placement guarantee.'}
            </p>
          </div>
          <Link to="/student/aptitude" className="btn-secondary shrink-0 text-xs">
            Practice Tests
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Available Jobs"
          value={ov.availableJobs ?? 0}
          subtitle="Active approved openings"
          icon={Briefcase}
          accent="primary"
        />
        <StatCard
          title="Applications Submitted"
          value={ov.applicationsSubmitted ?? 0}
          subtitle="Active submissions"
          icon={FileCheck2}
          accent="slate"
        />
        <StatCard
          title="Under Review"
          value={ov.underReview ?? 0}
          subtitle="Being screened by recruiters"
          icon={Clock}
          accent="warning"
        />
        <StatCard
          title="Shortlisted"
          value={ov.shortlisted ?? 0}
          subtitle="Cleared initial screening"
          icon={Sparkles}
          accent="primary"
        />
        <StatCard
          title="Interviews Scheduled"
          value={ov.interviewsScheduled ?? 0}
          subtitle="Upcoming rounds"
          icon={CalendarClock}
          accent="warning"
        />
        <StatCard
          title="Selected Offers"
          value={ov.selected ?? 0}
          subtitle={`Mock Score: ${ov.mockInterviewScore ?? 0}/100 · Aptitude: ${ov.aptitudeAverageScore ?? 0}%`}
          icon={Award}
          accent="success"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-secondary">Campus Announcements</h2>
          </div>
          <div className="mt-4 space-y-3">
            {announcements.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No announcements for your department yet.
              </p>
            ) : (
              announcements.map((item) => (
                <div key={item._id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-secondary">{item.title}</p>
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{item.content}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDate(item.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-secondary">Placement History</h2>
          <div className="mt-4 space-y-3">
            {placementHistory.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No placement offers recorded yet.
              </p>
            ) : (
              placementHistory.map((rec) => (
                <div key={rec._id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <p className="text-sm font-bold text-secondary">{rec.companyId?.companyName}</p>
                    <p className="text-xs text-slate-500">{rec.roleTitle} · {rec.packageLpa} LPA</p>
                  </div>
                  <StatusBadge status={rec.offerStatus} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
