import { useCallback, useEffect, useState } from 'react';
import { Plus, UserPlus, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';

const FacultyManagement = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();
  const [faculty, setFaculty] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assigningFaculty, setAssigningFaculty] = useState(null);
  const [assignDept, setAssignDept] = useState('');
  const [assignYear, setAssignYear] = useState('');

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const fetchFaculty = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/faculty', {
        params: { page, limit: 10, ...(search ? { search } : {}) }
      });
      setFaculty(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  const openCreate = () => {
    reset({
      name: '',
      email: '',
      password: '',
      employeeId: '',
      department: institution.departments?.[0] || 'CSE',
      designation: 'Assistant Professor',
      phone: '',
      specialization: ''
    });
    setShowCreateModal(true);
  };

  const onCreateFaculty = async (values) => {
    try {
      await api.post('/faculty', values);
      showToast({ type: 'success', title: 'Faculty Created' });
      setShowCreateModal(false);
      fetchFaculty();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  const handleAssignBatch = async (e) => {
    e.preventDefault();
    if (!assigningFaculty || !assignDept) return;
    try {
      const { data } = await api.patch(`/faculty/${assigningFaculty._id}/assign-students`, {
        department: assignDept,
        ...(assignYear ? { graduationYear: Number(assignYear) } : {})
      });
      showToast({ type: 'success', title: 'Students Assigned', message: data.message });
      setAssigningFaculty(null);
      fetchFaculty();
    } catch (error) {
      showToast({ type: 'error', title: 'Assignment failed', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Faculty Member',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.fullName}</p>
          <p className="text-xs text-slate-500">{row.userId?.email}</p>
        </div>
      )
    },
    { key: 'employeeId', header: 'Employee ID' },
    {
      key: 'dept',
      header: 'Department & Role',
      render: (row) => `${row.department} · ${row.designation}`
    },
    {
      key: 'assigned',
      header: 'Assigned Students',
      render: (row) => <span className="font-semibold text-secondary">{row.assignedStudentsCount ?? 0}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setAssigningFaculty(row);
            setAssignDept(row.department);
            setAssignYear('');
          }}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <UserPlus className="h-3.5 w-3.5" /> Assign Cohort
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Faculty Mentors</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create faculty accounts and assign student cohorts for performance monitoring.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Faculty Member
        </button>
      </div>

      <DataTable
        columns={columns}
        data={faculty}
        isLoading={loading}
        searchValue={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder="Search name, employee ID, department..."
        pagination={pagination}
        onPageChange={setPage}
      />

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">Create Faculty Account</h2>
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onCreateFaculty)} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Full Name</label>
                  <input className="input-field" {...register('name', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Email</label>
                  <input type="email" className="input-field" {...register('email', { required: true })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Password</label>
                  <input type="password" className="input-field" {...register('password', { required: true, minLength: 8 })} />
                </div>
                <div>
                  <label className="input-label">Employee ID</label>
                  <input className="input-field" {...register('employeeId', { required: true })} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Department</label>
                  <select className="input-field" {...register('department')}>
                    {(institution.departments || ['CSE']).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Designation</label>
                  <input className="input-field" {...register('designation', { required: true })} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Creating...' : 'Create Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assigningFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">Assign Students to {assigningFaculty.fullName}</h2>
              <button type="button" onClick={() => setAssigningFaculty(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAssignBatch} className="mt-4 space-y-4">
              <div>
                <label className="input-label">Department</label>
                <select value={assignDept} onChange={(e) => setAssignDept(e.target.value)} className="input-field">
                  {(institution.departments || ['CSE']).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="input-label">Graduation Year (optional)</label>
                <input
                  type="number"
                  placeholder="Leave blank for entire department"
                  value={assignYear}
                  onChange={(e) => setAssignYear(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setAssigningFaculty(null)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Assign Students</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyManagement;

