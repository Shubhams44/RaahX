import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, MapPin, IndianRupee, CheckCircle2, AlertCircle, Sparkles, X } from 'lucide-react';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const BrowseJobs = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [jobType, setJobType] = useState('');
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [minPackage, setMinPackage] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const [selectedJob, setSelectedJob] = useState(null);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, recRes] = await Promise.all([
        api.get('/jobs', {
          params: {
            limit: 50,
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
            ...(jobType ? { jobType } : {}),
            ...(department ? { department } : {}),
            ...(location ? { location } : {}),
            ...(minPackage ? { minPackage } : {}),
            ...(eligibleOnly ? { eligibleOnly: 'true' } : {})
          }
        }),
        api.get('/jobs/recommended')
      ]);
      setJobs(jobsRes.data.data || []);
      setRecommended(recRes.data.data || []);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, jobType, department, location, minPackage, eligibleOnly, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleApply = async (jobId) => {
    setApplying(true);
    try {
      await api.post('/applications', { jobId, coverNote });
      showToast({
        type: 'success',
        title: 'Application Submitted',
        message: 'Your application has been recorded and the recruiter has been notified.'
      });
      setSelectedJob(null);
      setCoverNote('');
      fetchJobs();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Cannot Apply',
        message: error.response?.data?.message || 'Eligibility check failed.'
      });
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Browse Campus Jobs & Internships</h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time eligibility verification and skill match scores based on your MongoDB profile.
        </p>
      </div>

      {recommended.length > 0 && (
        <div className="card-surface border-blue-200 bg-blue-50/40 p-5">
          <div className="flex items-center gap-2 text-primary font-bold text-sm">
            <Sparkles className="h-4 w-4" /> Recommended Eligible Matches
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.slice(0, 3).map((job) => (
              <button
                key={job._id}
                type="button"
                onClick={() => setSelectedJob(job)}
                className="rounded-xl border border-blue-200 bg-white p-3.5 text-left transition hover:border-primary"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-secondary text-sm line-clamp-1">{job.title}</p>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-primary">
                    {job.eligibilityResult?.skillMatchScore ?? 0}% match
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{job.companyId?.companyName}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card-surface p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="text"
          placeholder="Search role or skill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field lg:col-span-2"
        />
        <select value={jobType} onChange={(e) => setJobType(e.target.value)} className="input-field">
          <option value="">All Roles</option>
          <option value="full_time">Full Time</option>
          <option value="internship">Internship</option>
          <option value="ppo">PPO</option>
        </select>
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field">
          <option value="">All Depts</option>
          {(institution.departments || []).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Location..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="input-field"
        />
        <div className="flex items-center gap-2">
          <input
            type="number"
            step="1"
            placeholder="Min LPA"
            value={minPackage}
            onChange={(e) => setMinPackage(e.target.value)}
            className="input-field"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-secondary sm:col-span-2">
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
          />
          Show Eligible Jobs Only
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Evaluating job eligibility..." />
      ) : jobs.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No active approved job postings match your filters right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => {
            const elig = job.eligibilityResult || { isEligible: false, reasons: [], skillMatchScore: 0 };
            const app = job.myApplication;

            return (
              <div key={job._id} className="card-surface p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-secondary">{job.title}</h3>
                      <p className="text-sm font-medium text-slate-600">{job.companyId?.companyName}</p>
                    </div>
                    {app ? (
                      <StatusBadge status={app.status} />
                    ) : elig.isEligible ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Eligible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-danger">
                        <AlertCircle className="h-3.5 w-3.5" /> Ineligible
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      {job.jobType.replace('_', ' ')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {job.location} ({job.workMode})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <IndianRupee className="h-3.5 w-3.5 text-slate-400" />
                      {job.jobType === 'internship'
                        ? `₹${job.stipendMonthly}/mo`
                        : `${job.packageLpa?.min ?? 0}–${job.packageLpa?.max ?? 0} LPA`}
                    </span>
                  </div>

                  {!elig.isEligible && elig.reasons?.length > 0 && (
                    <div className="mt-3 rounded-lg border border-red-100 bg-red-50/70 px-3 py-2 text-xs text-danger">
                      {elig.reasons[0]}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    Deadline: <strong>{formatDate(job.applicationDeadline)}</strong> · Skill match{' '}
                    <strong>{elig.skillMatchScore}%</strong>
                  </span>
                  {app ? (
                    <Link to={`/student/applications/${app._id}`} className="btn-secondary px-3 py-1.5 text-xs">
                      Track Status
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedJob(job)}
                      className="btn-primary px-3.5 py-1.5 text-xs"
                    >
                      View & Apply
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-secondary">{selectedJob.title}</h2>
                <p className="text-sm text-slate-500">
                  {selectedJob.companyId?.companyName} · {selectedJob.location}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedJob(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <p className="whitespace-pre-line">{selectedJob.description}</p>
              <p>
                <strong>Required Skills:</strong>{' '}
                {selectedJob.requiredSkills?.join(', ') || 'Not specified'}
              </p>
              <p>
                <strong>Min CGPA:</strong> {selectedJob.eligibility?.minCgpa ?? 0} ·{' '}
                <strong>Max Active Backlogs:</strong> {selectedJob.eligibility?.maxActiveBacklogs ?? 0}
              </p>
            </div>

            {!selectedJob.eligibilityResult?.isEligible ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-danger space-y-1">
                <p className="font-bold">You are not eligible to apply for this drive:</p>
                {(selectedJob.eligibilityResult?.reasons || []).map((r, i) => (
                  <p key={i}>• {r}</p>
                ))}
              </div>
            ) : selectedJob.myApplication ? (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-primary">
                You have already applied for this position.
              </div>
            ) : (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <label className="input-label">Optional Cover Note for Recruiter</label>
                <textarea
                  rows={2}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Briefly highlight relevant projects or coursework..."
                  className="input-field"
                />
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setSelectedJob(null)} className="btn-secondary">
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => handleApply(selectedJob._id)}
                    className="btn-primary"
                  >
                    {applying ? 'Submitting...' : 'Confirm & Apply'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseJobs;

