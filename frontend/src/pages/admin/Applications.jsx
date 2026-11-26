import { useCallback, useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/formatters';

const AdminApplications = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/applications', {
        params: {
          page,
          limit: 10,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(deptFilter ? { department: deptFilter } : {})
        }
      });
      setApplications(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, deptFilter, showToast]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.studentId?.personalDetails?.fullName}</p>
          <p className="text-xs text-slate-500">
            {row.studentId?.academicDetails?.rollNumber} · {row.studentId?.academicDetails?.department}
          </p>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Company / Role',
      render: (row) => (
        <div>
          <p className="font-medium text-secondary">{row.jobId?.title}</p>
          <p className="text-xs text-slate-500">{row.companyId?.companyName}</p>
        </div>
      )
    },
    {
      key: 'skillMatch',
      header: 'Skill Match',
      render: (row) => `${row.skillMatchScore ?? 0}%`
    },
    {
      key: 'status',
      header: 'Stage',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'appliedAt',
      header: 'Applied On',
      render: (row) => formatDate(row.createdAt)
    },
    {
      key: 'actions',
      header: 'Details',
      render: (row) => (
        <button
          type="button"
          onClick={() => setViewing(row)}
          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
        >
          <Eye className="h-4 w-4" />
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Application Monitoring</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor all campus applications, shortlists, rejections, and selections across drives.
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
        searchPlaceholder="Search student name or roll no..."
        pagination={pagination}
        onPageChange={setPage}
        filtersSlot={
          <>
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
              <option value="withdrawn">Withdrawn</option>
            </select>
            <select
              value={deptFilter}
              onChange={(e) => {
                setPage(1);
                setDeptFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Departments</option>
              {(institution.departments || []).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </>
        }
      />

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">Application Audit Trail</h2>
              <button type="button" onClick={() => setViewing(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-1 text-sm">
              <p><strong>Candidate:</strong> {viewing.studentId?.personalDetails?.fullName}</p>
              <p><strong>Company / Role:</strong> {viewing.companyId?.companyName} — {viewing.jobId?.title}</p>
              <p><strong>Current Status:</strong> <StatusBadge status={viewing.status} /></p>
              {viewing.offeredPackageLpa && <p><strong>Offered Package:</strong> {viewing.offeredPackageLpa} LPA</p>}
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <p className="text-xs font-bold uppercase text-slate-500">Status History</p>
              {(viewing.statusHistory || []).map((entry, idx) => (
                <div key={idx} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                  <div className="flex justify-between font-semibold text-secondary">
                    <span className="uppercase">{entry.status.replace(/_/g, ' ')}</span>
                    <span className="text-slate-400">{formatDate(entry.changedAt)}</span>
                  </div>
                  {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApplications;

