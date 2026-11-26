import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, List, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from './DataTable';
import StatusBadge from './StatusBadge';
import ConfirmDialog from './ConfirmDialog';
import InterviewCalendar from './InterviewCalendar';
import { formatDate } from '../utils/formatters';

const InterviewSchedulerView = ({ title, subtitle, showCompanyColumn = true }) => {
  const { showToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [resultFilter, setResultFilter] = useState('');
  const [viewMode, setViewMode] = useState('list');

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [deletingInterview, setDeletingInterview] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/interviews', {
        params: {
          page,
          limit: viewMode === 'calendar' ? 100 : 10,
          ...(resultFilter ? { result: resultFilter } : {})
        }
      });
      setInterviews(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [page, viewMode, resultFilter, showToast]);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  useEffect(() => {
    api
      .get('/applications?limit=100')
      .then(({ data }) => {
        const eligibleApps = (data.data || []).filter(
          (a) => !['rejected', 'withdrawn'].includes(a.status)
        );
        setApplications(eligibleApps);
      })
      .catch(() => {});
  }, []);

  const openScheduleModal = () => {
    setEditingInterview(null);
    reset({
      applicationId: applications[0]?._id || '',
      roundNumber: 1,
      roundName: 'Technical Round 1',
      roundType: 'technical',
      scheduledDate: '',
      scheduledTime: '10:30 AM',
      durationMinutes: 45,
      mode: 'online',
      venueOrLink: '',
      interviewerName: ''
    });
    setShowScheduleModal(true);
  };

  const openEditModal = (interview) => {
    setEditingInterview(interview);
    reset({
      roundName: interview.roundName,
      roundType: interview.roundType,
      scheduledDate: interview.scheduledDate ? interview.scheduledDate.slice(0, 10) : '',
      scheduledTime: interview.scheduledTime,
      durationMinutes: interview.durationMinutes || 45,
      mode: interview.mode,
      venueOrLink: interview.venueOrLink,
      interviewerName: interview.interviewerName || '',
      result: interview.result || 'pending',
      feedback: interview.feedback || ''
    });
    setShowScheduleModal(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editingInterview) {
        await api.put(`/interviews/${editingInterview._id}`, values);
        showToast({ type: 'success', title: 'Interview Updated' });
      } else {
        await api.post('/interviews', values);
        showToast({
          type: 'success',
          title: 'Interview Scheduled',
          message: 'Student notified in-app and by email (if SMTP configured).'
        });
      }
      setShowScheduleModal(false);
      fetchInterviews();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  const handleDelete = async () => {
    if (!deletingInterview) return;
    try {
      await api.delete(`/interviews/${deletingInterview._id}`);
      showToast({ type: 'success', title: 'Interview Cancelled' });
      setDeletingInterview(null);
      fetchInterviews();
    } catch (error) {
      showToast({ type: 'error', title: 'Cancel failed', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'candidate',
      header: 'Candidate',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">
            {row.studentId?.personalDetails?.fullName}
          </p>
          <p className="text-xs text-slate-500">
            {row.studentId?.academicDetails?.rollNumber} · {row.jobId?.title}
          </p>
        </div>
      )
    },
    ...(showCompanyColumn
      ? [
          {
            key: 'company',
            header: 'Company',
            render: (row) => row.companyId?.companyName || '—'
          }
        ]
      : []),
    {
      key: 'round',
      header: 'Round',
      render: (row) => (
        <div>
          <p className="font-medium text-secondary">
            R{row.roundNumber}: {row.roundName}
          </p>
          <p className="text-xs capitalize text-slate-500">{row.roundType}</p>
        </div>
      )
    },
    {
      key: 'schedule',
      header: 'Date & Time',
      render: (row) => (
        <div>
          <p className="font-medium text-secondary">{formatDate(row.scheduledDate)}</p>
          <p className="text-xs text-slate-500">
            {row.scheduledTime} · {row.mode}
          </p>
        </div>
      )
    },
    {
      key: 'result',
      header: 'Result',
      render: (row) => <StatusBadge status={row.result} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Edit / Update Result"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingInterview(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-danger hover:bg-red-50"
            title="Cancel Interview"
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
          <h1 className="text-2xl font-bold text-secondary">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-primary-light text-primary' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'calendar' ? 'bg-primary-light text-primary' : 'text-slate-600'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
          <button type="button" onClick={openScheduleModal} className="btn-primary">
            <Plus className="h-4 w-4" /> Schedule Interview
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <InterviewCalendar interviews={interviews} onSelectInterview={openEditModal} />
      ) : (
        <DataTable
          columns={columns}
          data={interviews}
          isLoading={loading}
          emptyMessage="No interviews scheduled yet."
          pagination={pagination}
          onPageChange={setPage}
          filtersSlot={
            <select
              value={resultFilter}
              onChange={(e) => {
                setPage(1);
                setResultFilter(e.target.value);
              }}
              className="input-field w-auto"
            >
              <option value="">All Results</option>
              <option value="pending">Pending</option>
              <option value="cleared">Cleared</option>
              <option value="failed">Failed</option>
              <option value="rescheduled">Rescheduled</option>
              <option value="absent">Absent</option>
            </select>
          }
        />
      )}

      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {editingInterview ? 'Update Interview / Result' : 'Schedule Interview Round'}
              </h2>
              <button type="button" onClick={() => setShowScheduleModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
              {!editingInterview && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="input-label">Candidate Application</label>
                    <select className="input-field" {...register('applicationId', { required: true })}>
                      {applications.map((a) => (
                        <option key={a._id} value={a._id}>
                          {a.studentId?.personalDetails?.fullName} — {a.jobId?.title} ({a.companyId?.companyName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label">Round #</label>
                    <input type="number" min={1} className="input-field" {...register('roundNumber', { required: true })} />
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Round Name</label>
                  <input className="input-field" {...register('roundName', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Round Type</label>
                  <select className="input-field" {...register('roundType')}>
                    <option value="aptitude">Aptitude</option>
                    <option value="technical">Technical</option>
                    <option value="gd">Group Discussion</option>
                    <option value="managerial">Managerial</option>
                    <option value="hr">HR</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="input-label">Date</label>
                  <input type="date" className="input-field" {...register('scheduledDate', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Time</label>
                  <input className="input-field" placeholder="10:30 AM" {...register('scheduledTime', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Mode</label>
                  <select className="input-field" {...register('mode')}>
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Meeting Link / Venue</label>
                  <input className="input-field" placeholder="https://meet... or Room 302" {...register('venueOrLink', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Interviewer Name</label>
                  <input className="input-field" {...register('interviewerName')} />
                </div>
              </div>

              {editingInterview && (
                <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-200 pt-3">
                  <div>
                    <label className="input-label">Round Result</label>
                    <select className="input-field" {...register('result')}>
                      <option value="pending">Pending</option>
                      <option value="cleared">Cleared</option>
                      <option value="failed">Failed</option>
                      <option value="rescheduled">Rescheduled</option>
                      <option value="absent">Absent</option>
                    </select>
                  </div>
                  <div>
                    <label className="input-label">Interviewer Feedback</label>
                    <input className="input-field" {...register('feedback')} />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowScheduleModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Saving...' : editingInterview ? 'Save Changes' : 'Schedule Interview'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingInterview)}
        title="Cancel Interview"
        message={`Cancel ${deletingInterview?.roundName} for ${deletingInterview?.studentId?.personalDetails?.fullName}?`}
        confirmText="Cancel Interview"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeletingInterview(null)}
      />
    </div>
  );
};

export default InterviewSchedulerView;

