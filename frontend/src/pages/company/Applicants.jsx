import { useCallback, useEffect, useState } from 'react';
import { Download, Eye, X } from 'lucide-react';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

const Applicants = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [jobFilter, setJobFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [minCgpaFilter, setMinCgpaFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedApp, setSelectedApp] = useState(null);
  const [offeredPackageLpa, setOfferedPackageLpa] = useState('');
  const [offerDetails, setOfferDetails] = useState('');

  useEffect(() => {
    api.get('/jobs?limit=100').then(({ data }) => setJobs(data.data || [])).catch(() => {});
  }, []);

  const fetchApplicants = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/applications', {
        params: {
          page,
          limit: 10,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(jobFilter ? { jobId: jobFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(deptFilter ? { department: deptFilter } : {}),
          ...(minCgpaFilter ? { minCgpa: minCgpaFilter } : {})
        }
      });
      setApplications(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Failed to load applicants', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, jobFilter, statusFilter, deptFilter, minCgpaFilter, showToast]);

  useEffect(() => {
    fetchApplicants();
  }, [fetchApplicants]);

  const handleStatusUpdate = async (applicationId, status) => {
    try {
      await api.patch(`/applications/${applicationId}/status`, {
        status,
        ...(status === 'selected' && offeredPackageLpa !== ''
          ? { offeredPackageLpa: Number(offeredPackageLpa), offerDetails }
          : {})
      });
      showToast({
        type: 'success',
        title: 'Status Updated',
        message: `Candidate moved to "${status.replace(/_/g, ' ')}".`
      });
      setSelectedApp(null);
      setOfferedPackageLpa('');
      setOfferDetails('');
      fetchApplicants();
    } catch (error) {
      showToast({ type: 'error', title: 'Update failed', message: error.response?.data?.message });
    }
  };

  const handleDownloadResume = async (studentId, fallbackName) => {
    try {
      const res = await api.get(`/students/${studentId}/resume`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fallbackName || 'candidate-resume.pdf';
      link.click();
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      showToast({ type: 'error', title: 'Resume unavailable', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.studentId?.personalDetails?.fullName}</p>
          <p className="text-xs text-slate-500">
            {row.studentId?.academicDetails?.rollNumber} · {row.studentId?.userId?.email}
          </p>
        </div>
      )
    },
    {
      key: 'job',
      header: 'Applied Role',
      render: (row) => row.jobId?.title || '—'
    },
    {
      key: 'academic',
      header: 'Dept / CGPA',
      render: (row) =>
        `${row.studentId?.academicDetails?.department || '—'} · ${row.studentId?.academicDetails?.cgpa ?? 0} CGPA`
    },
    {
      key: 'status',
      header: 'Stage',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedApp(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Review candidate & change stage"
          >
            <Eye className="h-4 w-4" />
          </button>
          {row.studentId?.resume?.fileUrl && (
            <button
              type="button"
              onClick={() =>
                handleDownloadResume(row.studentId._id, row.studentId?.resume?.fileName)
              }
              className="rounded-lg border border-slate-200 p-1.5 text-primary hover:bg-blue-50"
              title="Download Resume PDF"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Applicants</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review candidates who applied strictly to your company&apos;s job postings.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={applications}
        isLoading={loading}
        searchValue={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search candidate name or roll no..."
        pagination={pagination}
        onPageChange={setPage}
        filtersSlot={
          <>
            <select
              value={jobFilter}
              onChange={(e) => {
                setPage(1);
                setJobFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Jobs</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>{j.title}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Stages</option>
              <option value="applied">Applied</option>
              <option value="under_review">Under Review</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="assessment">Assessment</option>
              <option value="interview_scheduled">Interview Scheduled</option>
              <option value="selected">Selected</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={deptFilter}
              onChange={(e) => {
                setPage(1);
                setDeptFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Depts</option>
              {(institution.departments || []).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Min CGPA"
              value={minCgpaFilter}
              onChange={(e) => {
                setPage(1);
                setMinCgpaFilter(e.target.value);
              }}
              className="input-field w-28"
            />
          </>
        }
      />

      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {selectedApp.studentId?.personalDetails?.fullName}
              </h2>
              <button type="button" onClick={() => setSelectedApp(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <p><strong>Applied Role:</strong> {selectedApp.jobId?.title}</p>
              <p><strong>Department / Year:</strong> {selectedApp.studentId?.academicDetails?.department} · {selectedApp.studentId?.academicDetails?.graduationYear}</p>
              <p><strong>CGPA / Backlogs:</strong> {selectedApp.studentId?.academicDetails?.cgpa} · {selectedApp.studentId?.academicDetails?.activeBacklogs} active</p>
              <p><strong>Skills:</strong> {selectedApp.studentId?.professionalDetails?.technicalSkills?.join(', ') || 'None'}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Update Recruitment Stage
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="number"
                  step="0.5"
                  placeholder="Offered Package LPA (if selecting)"
                  value={offeredPackageLpa}
                  onChange={(e) => setOfferedPackageLpa(e.target.value)}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Offer details / notes"
                  value={offerDetails}
                  onChange={(e) => setOfferDetails(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(selectedApp._id, 'under_review')}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Under Review
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(selectedApp._id, 'shortlisted')}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(selectedApp._id, 'assessment')}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Move to Assessment
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(selectedApp._id, 'selected')}
                  className="rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Select & Record Offer
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(selectedApp._id, 'rejected')}
                  className="btn-danger px-3 py-1.5 text-xs"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Applicants;

