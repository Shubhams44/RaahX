import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, XCircle } from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const PIPELINE_STEPS = [
  { key: 'applied', label: 'Applied' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'assessment', label: 'Assessment' },
  { key: 'interview_scheduled', label: 'Interview Scheduled' },
  { key: 'selected', label: 'Selected' }
];

const ApplicationDetails = () => {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDetails = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/applications/${id}`);
        setApplication(data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load application details.');
      } finally {
        setLoading(false);
      }
    };
    loadDetails();
  }, [id]);

  if (loading) {
    return <LoadingSpinner label="Loading application timeline..." />;
  }

  if (error || !application) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-danger">
        {error || 'Application not found.'}
      </div>
    );
  }

  const currentStatus = application.status;
  const isTerminalNegative = currentStatus === 'rejected' || currentStatus === 'withdrawn';
  const currentStepIdx = PIPELINE_STEPS.findIndex((s) => s.key === currentStatus);
  const historyStatuses = new Set((application.statusHistory || []).map((h) => h.status));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/student/applications"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Applications
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-secondary">{application.jobId?.title}</h1>
          <p className="text-sm text-slate-600">
            {application.companyId?.companyName} · Skill Match: {application.skillMatchScore ?? 0}%
          </p>
        </div>
        <StatusBadge status={currentStatus} />
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-bold text-secondary">Recruitment Journey Timeline</h2>

        {isTerminalNegative && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-danger">
            <XCircle className="h-4 w-4" />
            Application status: {currentStatus.replace(/_/g, ' ').toUpperCase()}
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {PIPELINE_STEPS.map((step, index) => {
            const reached =
              historyStatuses.has(step.key) || (currentStepIdx >= 0 && index <= currentStepIdx);
            const isCurrent = currentStatus === step.key;

            return (
              <div
                key={step.key}
                className={`rounded-xl border p-3.5 ${
                  isCurrent
                    ? 'border-primary bg-blue-50/70'
                    : reached
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  {reached ? (
                    <CheckCircle2
                      className={`h-4 w-4 ${isCurrent ? 'text-primary' : 'text-success'}`}
                    />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300" />
                  )}
                  <span className="text-xs font-bold text-secondary">{step.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-bold text-secondary">Status Audit Log</h2>
        <div className="mt-4 space-y-3">
          {(application.statusHistory || []).map((entry, idx) => (
            <div
              key={idx}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold uppercase text-secondary">
                  {entry.status.replace(/_/g, ' ')}
                </p>
                {entry.note && <p className="text-xs text-slate-600">{entry.note}</p>}
              </div>
              <span className="text-xs text-slate-400">{formatDate(entry.changedAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ApplicationDetails;

