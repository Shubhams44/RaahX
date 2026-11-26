import { useCallback, useEffect, useState } from 'react';
import { Plus, Check, XCircle, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const AdminJobs = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [approvalFilter, setApprovalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    api
      .get('/companies?approvalStatus=approved&limit=100')
      .then(({ data }) => setCompanies(data.data || []))
      .catch(() => {});
  }, []);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/jobs', {
        params: {
          page,
          limit: 10,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(approvalFilter ? { approvalStatus: approvalFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {})
        }
      });
      setJobs(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, approvalFilter, statusFilter, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleApproval = async (jobId, approvalStatus) => {
    try {
      await api.patch(`/jobs/${jobId}/approval`, { approvalStatus });
      showToast({ type: 'success', title: `Job ${approvalStatus}` });
      fetchJobs();
    } catch (error) {
      showToast({ type: 'error', title: 'Update failed', message: error.response?.data?.message });
    }
  };

  const handleToggleStatus = async (job) => {
    const nextStatus = job.status === 'active' ? 'closed' : 'active';
    try {
      await api.put(`/jobs/${job._id}`, { status: nextStatus });
      showToast({ type: 'success', title: `Job ${nextStatus}` });
      fetchJobs();
    } catch (error) {
      showToast({ type: 'error', title: 'Update failed', message: error.response?.data?.message });
    }
  };

  const handleDelete = async (jobId) => {
    try {
      const { data } = await api.delete(`/jobs/${jobId}`);
      showToast({ type: 'success', title: 'Done', message: data.message });
      fetchJobs();
    } catch (error) {
      showToast({ type: 'error', title: 'Action failed', message: error.response?.data?.message });
    }
  };

  const openCreateModal = () => {
    reset({
      companyId: companies[0]?._id || '',
      title: '',
      jobType: 'full_time',
      description: '',
      skillsText: '',
      minPackage: 0,
      maxPackage: 0,
      location: '',
      minCgpa: 6.5,
      maxActiveBacklogs: 0,
      departmentsText: (institution.departments || []).join(', '),
      applicationDeadline: ''
    });
    setShowCreateModal(true);
  };

  const onCreateJob = async (values) => {
    const splitCsv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
    try {
      await api.post('/jobs', {
        companyId: values.companyId,
        title: values.title,
        jobType: values.jobType,
        description: values.description,
        requiredSkills: splitCsv(values.skillsText),
        packageLpa: { min: Number(values.minPackage || 0), max: Number(values.maxPackage || 0) },
        location: values.location,
        eligibility: {
          minCgpa: Number(values.minCgpa || 0),
          maxActiveBacklogs: Number(values.maxActiveBacklogs || 0),
          eligibleDepartments: splitCsv(values.departmentsText)
        },
        applicationDeadline: values.applicationDeadline
      });
      showToast({ type: 'success', title: 'Job Created & Approved' });
      setShowCreateModal(false);
      fetchJobs();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Create failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  const columns = [
    {
      key: 'job',
      header: 'Job / Company',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.title}</p>
          <p className="text-xs text-slate-500">
            {row.companyId?.companyName} · {row.location}
          </p>
        </div>
      )
    },
    {
      key: 'package',
      header: 'Compensation',
      render: (row) => `${row.packageLpa?.min ?? 0}–${row.packageLpa?.max ?? 0} LPA`
    },
    { key: 'deadline', header: 'Deadline', render: (row) => formatDate(row.applicationDeadline) },
    { key: 'applicants', header: 'Applicants', render: (row) => row.applicantCount ?? 0 },
    { key: 'approval', header: 'Approval', render: (row) => <StatusBadge status={row.approvalStatus} /> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.approvalStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => handleApproval(row._id, 'approved')}
              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-success hover:bg-emerald-100"
              title="Approve Job"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          {row.approvalStatus !== 'rejected' && (
            <button
              type="button"
              onClick={() => handleApproval(row._id, 'rejected')}
              className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-danger hover:bg-red-100"
              title="Reject Job"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleToggleStatus(row)}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {row.status === 'active' ? 'Close' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row._id)}
            className="rounded-lg border border-slate-200 p-1.5 text-danger hover:bg-red-50"
            title="Delete / Close"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Job Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Approve company job postings, manage eligibility rules, and control drive visibility.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Job
        </button>
      </div>

      <DataTable
        columns={columns}
        data={jobs}
        isLoading={loading}
        searchValue={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search job title, skill, location..."
        pagination={pagination}
        onPageChange={setPage}
        filtersSlot={
          <>
            <select
              value={approvalFilter}
              onChange={(e) => {
                setPage(1);
                setApprovalFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Approval States</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
              <option value="draft">Draft</option>
            </select>
          </>
        }
      />

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">Create Job Posting</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onCreateJob)} className="mt-4 space-y-4">
              <div>
                <label className="input-label">Approved Company</label>
                <select className="input-field" {...register('companyId', { required: true })}>
                  {companies.map((c) => (
                    <option key={c._id} value={c._id}>{c.companyName}</option>
                  ))}
                </select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Job Title</label>
                  <input className="input-field" {...register('title', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Type</label>
                  <select className="input-field" {...register('jobType')}>
                    <option value="full_time">Full Time</option>
                    <option value="internship">Internship</option>
                    <option value="ppo">PPO</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="input-label">Description</label>
                <textarea rows={3} className="input-field" {...register('description', { required: true, minLength: 10 })} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Min LPA</label>
                  <input type="number" step="0.5" className="input-field" {...register('minPackage')} />
                </div>
                <div>
                  <label className="input-label">Max LPA</label>
                  <input type="number" step="0.5" className="input-field" {...register('maxPackage')} />
                </div>
                <div>
                  <label className="input-label">Location</label>
                  <input className="input-field" {...register('location', { required: true })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Min CGPA</label>
                  <input type="number" step="0.1" className="input-field" {...register('minCgpa')} />
                </div>
                <div>
                  <label className="input-label">Max Backlogs</label>
                  <input type="number" className="input-field" {...register('maxActiveBacklogs')} />
                </div>
                <div>
                  <label className="input-label">Deadline</label>
                  <input type="date" className="input-field" {...register('applicationDeadline', { required: true })} />
                </div>
              </div>
              <div>
                <label className="input-label">Eligible Departments (comma-separated)</label>
                <input className="input-field" {...register('departmentsText')} />
              </div>
              <div>
                <label className="input-label">Required Skills (comma-separated)</label>
                <input className="input-field" {...register('skillsText')} />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Saving...' : 'Create & Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminJobs;

