import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const Announcements = () => {
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/announcements?limit=50');
      setAnnouncements(data.data || []);
    } catch (error) {
      showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const openNew = () => {
    setEditing(null);
    reset({ title: '', content: '', targetRole: 'all', targetDepartmentsText: '', priority: 'normal' });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    reset({
      title: item.title,
      content: item.content,
      targetRole: item.targetRoles?.[0] || 'all',
      targetDepartmentsText: (item.targetDepartments || []).join(', '),
      priority: item.priority || 'normal'
    });
    setShowModal(true);
  };

  const onSave = async (values) => {
    const targetDepartments = values.targetDepartmentsText
      ? values.targetDepartmentsText.split(',').map((d) => d.trim()).filter(Boolean)
      : [];

    const payload = {
      title: values.title,
      content: values.content,
      targetRoles: [values.targetRole || 'all'],
      targetDepartments,
      priority: values.priority,
      isActive: true
    };

    try {
      if (editing) {
        await api.put(`/announcements/${editing._id}`, payload);
        showToast({ type: 'success', title: 'Updated', message: 'Announcement updated.' });
      } else {
        await api.post('/announcements', payload);
        showToast({
          type: 'success',
          title: 'Published',
          message: 'Announcement saved and targeted users notified.'
        });
      }
      setShowModal(false);
      fetchAnnouncements();
    } catch (error) {
      showToast({ type: 'error', title: 'Failed', message: error.response?.data?.message });
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/announcements/${deleting._id}`);
      showToast({ type: 'success', title: 'Deleted', message: 'Announcement removed.' });
      setDeleting(null);
      fetchAnnouncements();
    } catch (error) {
      showToast({ type: 'error', title: 'Delete failed', message: error.response?.data?.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Announcements</h1>
          <p className="mt-1 text-sm text-slate-600">
            Broadcast placement updates to all students or target specific departments.
          </p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" /> New Announcement
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-slate-500">
          No announcements published yet. Create one to notify students and faculty.
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => (
            <div key={item._id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-secondary">{item.title}</h3>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-primary">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{item.content}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span>Roles: {item.targetRoles?.join(', ')}</span>
                    <span>
                      Departments:{' '}
                      {item.targetDepartments?.length ? item.targetDepartments.join(', ') : 'All'}
                    </span>
                    <span>Published {formatDate(item.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(item)}
                    className="btn-secondary px-3 py-1.5 text-xs text-danger hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {editing ? 'Edit Announcement' : 'Publish Announcement'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSave)} className="mt-4 space-y-4">
              <div>
                <label className="input-label">Title</label>
                <input className="input-field" {...register('title', { required: true, minLength: 3 })} />
              </div>

              <div>
                <label className="input-label">Message</label>
                <textarea rows={4} className="input-field" {...register('content', { required: true, minLength: 5 })} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Target Role</label>
                  <select className="input-field" {...register('targetRole')}>
                    <option value="all">All Users</option>
                    <option value="student">Students Only</option>
                    <option value="faculty">Faculty Only</option>
                    <option value="company">Companies Only</option>
                  </select>
                </div>
                <div>
                  <label className="input-label">Priority</label>
                  <select className="input-field" {...register('priority')}>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="input-label">
                  Target Departments (comma-separated, leave blank for all:{' '}
                  {(institution.departments || []).join(', ')})
                </label>
                <input className="input-field" placeholder="e.g. CSE, IT" {...register('targetDepartmentsText')} />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Saving...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        title="Delete Announcement"
        message={`Delete "${deleting?.title}"?`}
        confirmText="Delete"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

export default Announcements;

