import { useCallback, useEffect, useState } from 'react';
import { Plus, Download, CheckCircle2, Eye, Pencil, UserX, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { downloadCsv } from '../../utils/formatters';

const Students = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [minCgpaFilter, setMinCgpaFilter] = useState('');
  const [page, setPage] = useState(1);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(departmentFilter ? { department: departmentFilter } : {}),
        ...(yearFilter ? { graduationYear: yearFilter } : {}),
        ...(minCgpaFilter ? { minCgpa: minCgpaFilter } : {})
      };
      const { data } = await api.get('/students', { params });
      setStudents(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Failed to load students',
        message: error.response?.data?.message || 'Unexpected error'
      });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, departmentFilter, yearFilter, minCgpaFilter, showToast]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const openCreateModal = () => {
    setEditingStudent(null);
    reset({
      name: '',
      email: '',
      password: '',
      enrollmentNumber: '',
      rollNumber: '',
      course: institution.courses?.[0] || 'B.Tech',
      department: institution.departments?.[0] || 'CSE',
      graduationYear: new Date().getFullYear() + 1,
      cgpa: 0,
      activeBacklogs: 0,
      phone: ''
    });
    setShowFormModal(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    reset({
      name: student.personalDetails?.fullName || student.userId?.name || '',
      phone: student.personalDetails?.phone || '',
      course: student.academicDetails?.course || '',
      department: student.academicDetails?.department || '',
      graduationYear: student.academicDetails?.graduationYear || 2026,
      cgpa: student.academicDetails?.cgpa ?? 0,
      activeBacklogs: student.academicDetails?.activeBacklogs ?? 0,
      placementStatus: student.placementStatus || 'unplaced',
      isActive: student.userId?.isActive ?? true
    });
    setShowFormModal(true);
  };

  const onSaveStudent = async (values) => {
    try {
      if (editingStudent) {
        await api.put(`/students/${editingStudent._id}`, {
          name: values.name,
          phone: values.phone,
          course: values.course,
          department: values.department,
          graduationYear: Number(values.graduationYear),
          cgpa: Number(values.cgpa),
          activeBacklogs: Number(values.activeBacklogs),
          placementStatus: values.placementStatus,
          isActive: values.isActive
        });
        showToast({ type: 'success', title: 'Updated', message: 'Student details saved.' });
      } else {
        await api.post('/students', {
          name: values.name,
          email: values.email,
          password: values.password,
          phone: values.phone,
          institutionName: institution.institutionName,
          enrollmentNumber: values.enrollmentNumber,
          rollNumber: values.rollNumber,
          course: values.course,
          department: values.department,
          graduationYear: Number(values.graduationYear),
          cgpa: Number(values.cgpa),
          activeBacklogs: Number(values.activeBacklogs)
        });
        showToast({ type: 'success', title: 'Created', message: 'New student added to database.' });
      }
      setShowFormModal(false);
      fetchStudents();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message || 'Error'
      });
    }
  };

  const toggleVerify = async (student) => {
    try {
      await api.patch(`/students/${student._id}/verify`, {
        isVerifiedByAdmin: !student.isVerifiedByAdmin
      });
      showToast({
        type: 'success',
        title: student.isVerifiedByAdmin ? 'Verification Removed' : 'Student Verified'
      });
      fetchStudents();
    } catch (error) {
      showToast({ type: 'error', title: 'Action failed', message: error.response?.data?.message });
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setActionBusy(true);
    try {
      await api.delete(`/students/${confirmDeactivate._id}`);
      showToast({ type: 'success', title: 'Deactivated', message: 'Student account deactivated.' });
      setConfirmDeactivate(null);
      fetchStudents();
    } catch (error) {
      showToast({ type: 'error', title: 'Failed', message: error.response?.data?.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const { data } = await api.get('/students', {
        params: {
          limit: 100,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(departmentFilter ? { department: departmentFilter } : {}),
          ...(yearFilter ? { graduationYear: yearFilter } : {}),
          ...(minCgpaFilter ? { minCgpa: minCgpaFilter } : {})
        }
      });
      const rows = (data.data || []).map((s) => [
        s.personalDetails?.fullName || s.userId?.name,
        s.userId?.email,
        s.academicDetails?.rollNumber,
        s.academicDetails?.enrollmentNumber,
        s.academicDetails?.course,
        s.academicDetails?.department,
        s.academicDetails?.graduationYear,
        s.academicDetails?.cgpa,
        s.academicDetails?.activeBacklogs,
        s.isVerifiedByAdmin ? 'Verified' : 'Pending',
        s.placementStatus
      ]);
      downloadCsv(
        'raahx-students.csv',
        [
          'Full Name',
          'Email',
          'Roll No',
          'Enrollment No',
          'Course',
          'Department',
          'Grad Year',
          'CGPA',
          'Active Backlogs',
          'TPO Verification',
          'Placement Status'
        ],
        rows
      );
    } catch {
      showToast({ type: 'error', title: 'Export failed' });
    }
  };

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.personalDetails?.fullName || row.userId?.name}</p>
          <p className="text-xs text-slate-500">{row.userId?.email}</p>
        </div>
      )
    },
    {
      key: 'roll',
      header: 'Roll / Enrollment',
      render: (row) => (
        <div>
          <p className="font-medium text-secondary">{row.academicDetails?.rollNumber}</p>
          <p className="text-xs text-slate-500">{row.academicDetails?.enrollmentNumber}</p>
        </div>
      )
    },
    {
      key: 'academic',
      header: 'Dept / Batch',
      render: (row) => (
        <span>
          {row.academicDetails?.department} · {row.academicDetails?.graduationYear}
        </span>
      )
    },
    {
      key: 'cgpa',
      header: 'CGPA',
      render: (row) => (
        <span className="font-semibold text-secondary">{row.academicDetails?.cgpa ?? 0}</span>
      )
    },
    {
      key: 'verified',
      header: 'Verification',
      render: (row) => (
        <StatusBadge status={row.isVerifiedByAdmin ? 'approved' : 'pending'} />
      )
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
            onClick={() => setViewingStudent(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="View Profile"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Edit Student"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleVerify(row)}
            className={`rounded-lg border p-1.5 ${
              row.isVerifiedByAdmin
                ? 'border-emerald-200 bg-emerald-50 text-success'
                : 'border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-primary'
            }`}
            title={row.isVerifiedByAdmin ? 'Revoke verification' : 'Verify student'}
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          {row.userId?.isActive !== false && (
            <button
              type="button"
              onClick={() => setConfirmDeactivate(row)}
              className="rounded-lg border border-slate-200 p-1.5 text-danger hover:bg-red-50"
              title="Deactivate account"
            >
              <UserX className="h-4 w-4" />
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
          <h1 className="text-2xl font-bold text-secondary">Student Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, verify, and manage all registered students in MongoDB.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={openCreateModal} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Student
          </button>
        </div>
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
        searchPlaceholder="Search name, roll number, email..."
        pagination={pagination}
        onPageChange={setPage}
        filtersSlot={
          <>
            <select
              value={departmentFilter}
              onChange={(e) => {
                setPage(1);
                setDepartmentFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Departments</option>
              {(institution.departments || []).map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Grad Year"
              value={yearFilter}
              onChange={(e) => {
                setPage(1);
                setYearFilter(e.target.value);
              }}
              className="input-field w-28"
            />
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

      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSaveStudent)} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Full Name</label>
                  <input className="input-field" {...register('name', { required: 'Required' })} />
                  {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
                </div>
                {!editingStudent && (
                  <div>
                    <label className="input-label">Email</label>
                    <input type="email" className="input-field" {...register('email', { required: 'Required' })} />
                  </div>
                )}
              </div>

              {!editingStudent && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="input-label">Temporary Password</label>
                    <input type="password" className="input-field" {...register('password', { required: 'Required', minLength: 8 })} />
                  </div>
                  <div>
                    <label className="input-label">Enrollment No</label>
                    <input className="input-field" {...register('enrollmentNumber', { required: 'Required' })} />
                  </div>
                  <div>
                    <label className="input-label">Roll No</label>
                    <input className="input-field" {...register('rollNumber', { required: 'Required' })} />
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Course</label>
                  <select className="input-field" {...register('course')}>
                    {(institution.courses || ['B.Tech']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Department</label>
                  <select className="input-field" {...register('department')}>
                    {(institution.departments || ['CSE']).map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="input-label">Grad Year</label>
                  <input type="number" className="input-field" {...register('graduationYear', { required: true })} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">CGPA</label>
                  <input type="number" step="0.01" className="input-field" {...register('cgpa')} />
                </div>
                <div>
                  <label className="input-label">Active Backlogs</label>
                  <input type="number" className="input-field" {...register('activeBacklogs')} />
                </div>
                <div>
                  <label className="input-label">Phone</label>
                  <input className="input-field" {...register('phone')} />
                </div>
              </div>

              {editingStudent && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Placement Status</label>
                    <select className="input-field" {...register('placementStatus')}>
                      <option value="unplaced">Unplaced</option>
                      <option value="placed">Placed</option>
                      <option value="opted_out">Opted Out</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <input id="isActiveChk" type="checkbox" {...register('isActive')} />
                    <label htmlFor="isActiveChk" className="text-sm font-medium text-secondary">
                      Account Active
                    </label>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowFormModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">Student Profile</h2>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p><strong>Name:</strong> {viewingStudent.personalDetails?.fullName}</p>
              <p><strong>Email:</strong> {viewingStudent.userId?.email}</p>
              <p><strong>Phone:</strong> {viewingStudent.personalDetails?.phone || '—'}</p>
              <p><strong>Roll / Enrollment:</strong> {viewingStudent.academicDetails?.rollNumber} / {viewingStudent.academicDetails?.enrollmentNumber}</p>
              <p><strong>Course / Dept:</strong> {viewingStudent.academicDetails?.course} · {viewingStudent.academicDetails?.department}</p>
              <p><strong>CGPA / Backlogs:</strong> {viewingStudent.academicDetails?.cgpa} CGPA · {viewingStudent.academicDetails?.activeBacklogs} active</p>
              <p><strong>Skills:</strong> {viewingStudent.professionalDetails?.technicalSkills?.join(', ') || 'None added'}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmDeactivate)}
        title="Deactivate Student Account"
        message={`Deactivate ${confirmDeactivate?.personalDetails?.fullName}? They will no longer be able to log in.`}
        confirmText="Deactivate"
        variant="danger"
        isLoading={actionBusy}
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(null)}
      />
    </div>
  );
};

export default Students;

