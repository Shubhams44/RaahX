import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

const ManageJobs = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [deletingJob, setDeletingJob] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/jobs', {
        params: { page, limit: 10, ...(search ? { search } : {}) }
      });
      setJobs(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Failed to load jobs', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const openNewJob = () => {
    setEditingJob(null);
    reset({
      title: '',
      jobType: 'full_time',
      description: '',
      skillsText: '',
      minPackage: 0,
      maxPackage: 0,
      stipendMonthly: 0,
      location: '',
      workMode: 'onsite',
      openingsCount: 1,
      minCgpa: 6.5,
      maxActiveBacklogs: 0,
      allowHistoryBacklogs: true,
      departmentsText: (institution.departments || []).join(', '),
      graduationYearsText: String(new Date().getFullYear() + 1),
      applicationDeadline: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const openEditJob = (job) => {
    setEditingJob(job);
    reset({
      title: job.title,
      jobType: job.jobType,
      description: job.description,
      skillsText: (job.requiredSkills || []).join(', '),
      minPackage: job.packageLpa?.min ?? 0,
      maxPackage: job.packageLpa?.max ?? 0,
      stipendMonthly: job.stipendMonthly ?? 0,
      location: job.location,
      workMode: job.workMode || 'onsite',
      openingsCount: job.openingsCount || 1,
      minCgpa: job.eligibility?.minCgpa ?? 0,
      maxActiveBacklogs: job.eligibility?.maxActiveBacklogs ?? 0,
      allowHistoryBacklogs: job.eligibility?.allowHistoryBacklogs ?? true,
      departmentsText: (job.eligibility?.eligibleDepartments || []).join(', '),
      graduationYearsText: (job.eligibility?.graduationYears || []).join(', '),
      applicationDeadline: job.applicationDeadline ? job.applicationDeadline.slice(0, 10) : '',
      status: job.status
    });
    setShowModal(true);
  };

  const onSaveJob = async (values) => {
    const splitCsv = (str) =>
      String(str || '').split(',').map((s) => s.trim()).filter(Boolean);

    const payload = {
      title: values.title,
      jobType: values.jobType,
      description: values.description,
      requiredSkills: splitCsv(values.skillsText),
      packageLpa: {
        min: Number(values.minPackage || 0),
        max: Number(values.maxPackage || 0)
      },
      stipendMonthly: Number(values.stipendMonthly || 0),
      location: values.location,
      workMode: values.workMode,
      openingsCount: Number(values.openingsCount || 1),
      eligibility: {
        minCgpa: Number(values.minCgpa || 0),
        maxActiveBacklogs: Number(values.maxActiveBacklogs || 0),
        allowHistoryBacklogs: Boolean(values.allowHistoryBacklogs),
        eligibleDepartments: splitCsv(values.departmentsText),
        graduationYears: splitCsv(values.graduationYearsText).map(Number).filter(Boolean)
      },
      applicationDeadline: values.applicationDeadline,
      status: values.status
    };

    try {
      if (editingJob) {
        await api.put(`/jobs/${editingJob._id}`, payload);
        showToast({ type: 'success', title: 'Job Updated' });
      } else {
        await api.post('/jobs', payload);
        showToast({
          type: 'success',
          title: 'Job Posted',
          message: 'Submitted for TPO approval.'
        });
      }
      setShowModal(false);
      fetchJobs();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  const handleDelete = async () => {
    if (!deletingJob) return;
    try {
      const { data } = await api.delete(`/jobs/${deletingJob._id}`);
      showToast({ type: 'success', title: 'Done', message: data.message });
      setDeletingJob(null);
      fetchJobs();
    } catch (error) {
      showToast({ type: 'error', title: 'Failed', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Role',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.title}</p>
          <p className="text-xs text-slate-500 capitalize">
            {row.jobType.replace('_', ' ')} · {row.location} ({row.workMode})
          </p>
        </div>
      )
    },
    {
      key: 'package',
      header: 'Package / Stipend',
      render: (row) =>
        row.jobType === 'internship'
          ? `₹${row.stipendMonthly || 0}/mo`
          : `${row.packageLpa?.min ?? 0}–${row.packageLpa?.max ?? 0} LPA`
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (row) => formatDate(row.applicationDeadline)
    },
    {
      key: 'applicants',
      header: 'Applicants',
      render: (row) => <span className="font-semibold text-secondary">{row.applicantCount ?? 0}</span>
    },
    {
      key: 'approval',
      header: 'TPO Approval',
      render: (row) => <StatusBadge status={row.approvalStatus} />
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEditJob(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Edit Job"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingJob(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-danger hover:bg-red-50"
            title="Delete / Close Job"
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
          <h1 className="text-2xl font-bold text-secondary">Manage Jobs & Internships</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create job openings, define eligibility criteria, and monitor your postings.
          </p>
        </div>
        <button type="button" onClick={openNewJob} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Job Posting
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
      />

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {editingJob ? 'Edit Job Posting' : 'Create Job Posting'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSaveJob)} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Job Title</label>
                  <input className="input-field" {...register('title', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Opportunity Type</label>
                  <select className="input-field" {...register('jobType')}>
                    <option value="full_time">Full Time</option>
                    <option value="internship">Internship</option>
                    <option value="ppo">Internship + PPO</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="input-label">Job Description</label>
                <textarea rows={3} className="input-field" {...register('description', { required: true, minLength: 10 })} />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Min Package (LPA)</label>
                  <input type="number" step="0.5" className="input-field" {...register('minPackage')} />
                </div>
                <div>
                  <label className="input-label">Max Package (LPA)</label>
                  <input type="number" step="0.5" className="input-field" {...register('maxPackage')} />
                </div>
                <div>
                  <label className="input-label">Monthly Stipend (₹)</label>
                  <input type="number" className="input-field" {...register('stipendMonthly')} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Location</label>
                  <input className="input-field" {...register('location', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Work Mode</label>
                  <select className="input-field" {...register('workMode')}>
                    <option value="onsite">On-site</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Application Deadline</label>
                  <input type="date" className="input-field" {...register('applicationDeadline', { required: true })} />
                </div>
              </div>

              <div>
                <label className="input-label">Required Skills (comma-separated)</label>
                <input className="input-field" placeholder="React, Node.js, SQL" {...register('skillsText')} />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <h3 className="text-sm font-bold text-secondary">Eligibility Criteria</h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="input-label">Minimum CGPA</label>
                    <input type="number" step="0.1" min={0} max={10} className="input-field" {...register('minCgpa')} />
                  </div>
                  <div>
                    <label className="input-label">Max Active Backlogs</label>
                    <input type="number" min={0} className="input-field" {...register('maxActiveBacklogs')} />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input id="allowHist" type="checkbox" {...register('allowHistoryBacklogs')} />
                    <label htmlFor="allowHist" className="text-xs font-semibold text-secondary">
                      Allow History Backlogs
                    </label>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Eligible Departments (comma-separated)</label>
                    <input className="input-field" {...register('departmentsText')} />
                  </div>
                  <div>
                    <label className="input-label">Graduation Years (comma-separated)</label>
                    <input className="input-field" {...register('graduationYearsText')} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <select className="input-field w-40" {...register('status')}>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                </select>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSubmitting} className="btn-primary">
                    {isSubmitting ? 'Saving...' : 'Save Job'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingJob)}
        title="Delete / Close Job"
        message={`Remove "${deletingJob?.title}"? Jobs with existing applicants will be closed to preserve application history.`}
        confirmText="Proceed"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeletingJob(null)}
      />
    </div>
  );
};

export default ManageJobs;

