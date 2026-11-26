import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Undo2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { formatDate } from '../../utils/formatters';

const WITHDRAWABLE = ['applied', 'under_review', 'shortlisted', 'assessment'];

const MyApplications = () => {
  const { showToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [withdrawingApp, setWithdrawingApp] = useState(null);
  const [busy, setBusy] = useState(false);

  const fetchMyApplications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/applications/my', {
        params: statusFilter ? { status: statusFilter } : {}
      });
      setApplications(data.data || []);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    fetchMyApplications();
  }, [fetchMyApplications]);

  const handleWithdraw = async () => {
    if (!withdrawingApp) return;
    setBusy(true);
    try {
      await api.patch(`/applications/${withdrawingApp._id}/withdraw`, {});
      showToast({ type: 'success', title: 'Application Withdrawn' });
      setWithdrawingApp(null);
      fetchMyApplications();
    } catch (error) {
      showToast({ type: 'error', title: 'Cannot withdraw', message: error.response?.data?.message });
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: 'role',
      header: 'Role & Company',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.jobId?.title}</p>
          <p className="text-xs text-slate-500">{row.companyId?.companyName}</p>
        </div>
      )
    },
    {
      key: 'match',
      header: 'Skill Match',
      render: (row) => `${row.skillMatchScore ?? 0}%`
    },
    {
      key: 'appliedAt',
      header: 'Applied Date',
      render: (row) => formatDate(row.createdAt)
    },
    {
      key: 'status',
      header: 'Current Stage',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Link
            to={`/student/applications/${row._id}`}
            className="btn-secondary px-2.5 py-1.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5" /> Timeline
          </Link>
          {WITHDRAWABLE.includes(row.status) && (
            <button
              type="button"
              onClick={() => setWithdrawingApp(row)}
              className="btn-secondary px-2.5 py-1.5 text-xs text-danger hover:bg-red-50"
            >
              <Undo2 className="h-3.5 w-3.5" /> Withdraw
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">My Applications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track every job application stage and inspect your recruitment timeline.
          </p>
        </div>
        <Link to="/student/jobs" className="btn-primary">
          Browse More Jobs
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={applications}
        isLoading={loading}
        emptyMessage="You have not applied to any campus jobs yet."
        filtersSlot={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto"
          >
            <option value="">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="under_review">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="assessment">Assessment</option>
            <option value="interview_scheduled">Interview Scheduled</option>
            <option value="selected">Selected</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        }
      />

      <ConfirmDialog
        isOpen={Boolean(withdrawingApp)}
        title="Withdraw Application"
        message={`Withdraw your application for "${withdrawingApp?.jobId?.title}" at ${withdrawingApp?.companyId?.companyName}?`}
        confirmText="Withdraw"
        variant="danger"
        isLoading={busy}
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawingApp(null)}
      />
    </div>
  );
};

export default MyApplications;

