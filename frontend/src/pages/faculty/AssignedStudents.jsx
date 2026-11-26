import { useCallback, useEffect, useState } from 'react';
import { ThumbsUp, Eye, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

const AssignedStudents = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [viewing, setViewing] = useState(null);

  const fetchAssigned = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/faculty/assigned-students', {
        params: {
          page,
          limit: 10,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { placementStatus: statusFilter } : {})
        }
      });
      setStudents(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, showToast]);

  useEffect(() => {
    fetchAssigned();
  }, [fetchAssigned]);

  const toggleRecommend = async (student) => {
    try {
      await api.patch(`/faculty/students/${student._id}/evaluation`, {
        recommendedByFaculty: !student.recommendedByFaculty
      });
      showToast({
        type: 'success',
        title: student.recommendedByFaculty ? 'Recommendation Removed' : 'Student Recommended'
      });
      fetchAssigned();
    } catch (error) {
      showToast({ type: 'error', title: 'Action failed', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.personalDetails?.fullName}</p>
          <p className="text-xs text-slate-500">
            {row.academicDetails?.rollNumber} · {row.userId?.email}
          </p>
        </div>
      )
    },
    {
      key: 'cgpa',
      header: 'CGPA / Backlogs',
      render: (row) =>
        `${row.academicDetails?.cgpa ?? 0} CGPA · ${row.academicDetails?.activeBacklogs ?? 0} active`
    },
    {
      key: 'scores',
      header: 'Mock / Aptitude',
      render: (row) => `${row.mockInterviewScore ?? 0}/100 · ${row.aptitudeAverageScore ?? 0}%`
    },
    {
      key: 'placement',
      header: 'Placement',
      render: (row) => <StatusBadge status={row.placementStatus} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewing(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Inspect academic & skill details"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleRecommend(row)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-center gap-1 ${
              row.recommendedByFaculty
                ? 'border-emerald-200 bg-emerald-50 text-success'
                : 'border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-primary'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            {row.recommendedByFaculty ? 'Recommended' : 'Recommend'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Assigned Students</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor academic metrics, technical skills, and recommend candidates for drives.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={students}
        isLoading={loading}
        searchValue={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search student name, roll no, or skill..."
        pagination={pagination}
        onPageChange={setPage}
        filtersSlot={
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="input-field w-auto"
          >
            <option value="">All Placement Status</option>
            <option value="unplaced">Unplaced</option>
            <option value="placed">Placed</option>
          </select>
        }
      />

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface w-full max-w-lg p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">{viewing.personalDetails?.fullName}</h2>
              <button type="button" onClick={() => setViewing(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm"><strong>Department / Batch:</strong> {viewing.academicDetails?.department} · {viewing.academicDetails?.graduationYear}</p>
            <p className="text-sm"><strong>10th / 12th / CGPA:</strong> {viewing.academicDetails?.tenthPercentage}% / {viewing.academicDetails?.twelvePercentage}% / {viewing.academicDetails?.cgpa}</p>
            <p className="text-sm"><strong>Technical Skills:</strong> {viewing.professionalDetails?.technicalSkills?.join(', ') || 'None added'}</p>
            <p className="text-sm"><strong>Faculty Feedback:</strong> {viewing.facultyFeedback || 'No feedback recorded yet'}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignedStudents;

