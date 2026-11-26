import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Users,
  Sparkles,
  CalendarClock,
  Award,
  AlertTriangle
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const CompanyDashboard = () => {
  const { profile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [analyticsRes, jobsRes] = await Promise.all([
          api.get('/analytics/company'),
          api.get('/jobs?limit=5')
        ]);
        setAnalytics(analyticsRes.data.data);
        setRecentJobs(jobsRes.data.data || []);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading recruiter dashboard..." />;
  }

  const ov = analytics?.overview || {};
  const isApproved = profile?.approvalStatus === 'approved';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">
            {profile?.companyName || 'Company Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile?.industry} · {profile?.headquarters || 'Headquarters not set'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={profile?.approvalStatus || 'pending'} />
          <Link to="/company/jobs" className="btn-primary">
            Manage Jobs
          </Link>
        </div>
      </div>

      {!isApproved && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
          <div>
            <p className="font-bold">Company Registration Pending TPO Approval</p>
            <p className="mt-0.5 text-xs">
              Your profile can be completed now, and job posting unlocks as soon as the Institution
              Admin/TPO approves your registration.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Job Postings"
          value={ov.totalJobs ?? 0}
          subtitle="Created by your company"
          icon={Briefcase}
          accent="primary"
        />
        <StatCard
          title="Active Jobs"
          value={ov.activeJobs ?? 0}
          subtitle="Currently open for applications"
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          title="Total Applications"
          value={ov.totalApplications ?? 0}
          subtitle="Across your postings"
          icon={Users}
          accent="slate"
        />
        <StatCard
          title="Shortlisted Candidates"
          value={ov.shortlistedCandidates ?? 0}
          subtitle="Ready for rounds"
          icon={Sparkles}
          accent="primary"
        />
        <StatCard
          title="Scheduled Interviews"
          value={ov.scheduledInterviews ?? 0}
          subtitle="Pending / active rounds"
          icon={CalendarClock}
          accent="warning"
        />
        <StatCard
          title="Selected Candidates"
          value={ov.selectedCandidates ?? 0}
          subtitle="Offers extended"
          icon={Award}
          accent="success"
        />
      </div>

      <div className="card-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-secondary">Recent Job Postings</h2>
          <Link to="/company/applicants" className="text-xs font-semibold text-primary hover:underline">
            Review Applicants
          </Link>
        </div>
        <div className="mt-4 space-y-3">
          {recentJobs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No job postings created yet. Head to Manage Jobs to publish your first opportunity.
            </p>
          ) : (
            recentJobs.map((job) => (
              <div
                key={job._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-secondary">{job.title}</p>
                  <p className="text-xs text-slate-500">
                    {job.location} · {job.workMode} · {job.applicantCount ?? 0} applicant(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={job.approvalStatus} />
                  <StatusBadge status={job.status} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyDashboard;
