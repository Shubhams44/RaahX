import { useCallback, useEffect, useState } from 'react';
import { Plus, Check, XCircle, Eye, Pencil, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';

const Companies = () => {
  const { showToast } = useToast();
  const [companies, setCompanies] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [detailData, setDetailData] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/companies', {
        params: {
          page,
          limit: 10,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { approvalStatus: statusFilter } : {})
        }
      });
      setCompanies(data.data || []);
      setPagination(data.meta || null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Failed to load companies',
        message: error.response?.data?.message || 'Error'
      });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, showToast]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const openCreateModal = () => {
    setEditingCompany(null);
    reset({
      name: '',
      email: '',
      password: '',
      companyName: '',
      companyEmail: '',
      industry: '',
      headquarters: '',
      website: '',
      description: ''
    });
    setShowFormModal(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    reset({
      companyName: company.companyName,
      industry: company.industry,
      headquarters: company.headquarters || '',
      website: company.website || '',
      description: company.description || ''
    });
    setShowFormModal(true);
  };

  const onSaveCompany = async (values) => {
    try {
      if (editingCompany) {
        await api.put(`/companies/${editingCompany._id}`, {
          companyName: values.companyName,
          industry: values.industry,
          headquarters: values.headquarters,
          website: values.website,
          description: values.description
        });
        showToast({ type: 'success', title: 'Updated', message: 'Company profile updated.' });
      } else {
        await api.post('/companies', values);
        showToast({ type: 'success', title: 'Created', message: 'Company added and approved.' });
      }
      setShowFormModal(false);
      fetchCompanies();
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  const updateApproval = async (company, approvalStatus) => {
    try {
      await api.patch(`/companies/${company._id}/approval`, { approvalStatus });
      showToast({
        type: 'success',
        title: `Company ${approvalStatus}`,
        message: `${company.companyName} marked as ${approvalStatus}.`
      });
      fetchCompanies();
    } catch (error) {
      showToast({ type: 'error', title: 'Approval update failed', message: error.response?.data?.message });
    }
  };

  const openCompanyDetails = async (companyId) => {
    try {
      const { data } = await api.get(`/companies/${companyId}`);
      setDetailData(data.data);
    } catch (error) {
      showToast({ type: 'error', title: 'Unable to fetch details', message: error.response?.data?.message });
    }
  };

  const columns = [
    {
      key: 'company',
      header: 'Company',
      render: (row) => (
        <div>
          <p className="font-semibold text-secondary">{row.companyName}</p>
          <p className="text-xs text-slate-500">{row.companyEmail}</p>
        </div>
      )
    },
    { key: 'industry', header: 'Industry' },
    { key: 'headquarters', header: 'Location', render: (row) => row.headquarters || '—' },
    {
      key: 'status',
      header: 'Approval',
      render: (row) => <StatusBadge status={row.approvalStatus} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCompanyDetails(row._id)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="View profile & history"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            title="Edit company"
          >
            <Pencil className="h-4 w-4" />
          </button>
          {row.approvalStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => updateApproval(row, 'approved')}
              className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-success hover:bg-emerald-100"
              title="Approve company"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          {row.approvalStatus !== 'rejected' && (
            <button
              type="button"
              onClick={() => updateApproval(row, 'rejected')}
              className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-danger hover:bg-red-100"
              title="Reject company"
            >
              <XCircle className="h-4 w-4" />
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
          <h1 className="text-2xl font-bold text-secondary">Company Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify recruiter registrations, manage profiles, and inspect placement history.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Company
        </button>
      </div>

      <DataTable
        columns={columns}
        data={companies}
        isLoading={loading}
        searchValue={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search company name, email, industry..."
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
            <option value="">All Approval States</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        }
      />

      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">
                {editingCompany ? 'Edit Company' : 'Add Recruiter Company'}
              </h2>
              <button type="button" onClick={() => setShowFormModal(false)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSaveCompany)} className="mt-4 space-y-4">
              {!editingCompany && (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="input-label">HR Name</label>
                    <input className="input-field" {...register('name', { required: true })} />
                  </div>
                  <div>
                    <label className="input-label">Login Email</label>
                    <input type="email" className="input-field" {...register('email', { required: true })} />
                  </div>
                  <div>
                    <label className="input-label">Password</label>
                    <input type="password" className="input-field" {...register('password', { required: true, minLength: 8 })} />
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Company Name</label>
                  <input className="input-field" {...register('companyName', { required: true })} />
                </div>
                {!editingCompany && (
                  <div>
                    <label className="input-label">Official Company Email</label>
                    <input type="email" className="input-field" {...register('companyEmail', { required: true })} />
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label">Industry</label>
                  <input className="input-field" {...register('industry', { required: true })} />
                </div>
                <div>
                  <label className="input-label">Headquarters</label>
                  <input className="input-field" {...register('headquarters')} />
                </div>
              </div>

              <div>
                <label className="input-label">Website</label>
                <input className="input-field" {...register('website')} />
              </div>

              <div>
                <label className="input-label">Description</label>
                <textarea rows={3} className="input-field" {...register('description')} />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowFormModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting ? 'Saving...' : 'Save Company'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="card-surface max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-secondary">{detailData.company.companyName}</h2>
              <button type="button" onClick={() => setDetailData(null)} className="rounded p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p><strong>Industry:</strong> {detailData.company.industry}</p>
              <p><strong>Email:</strong> {detailData.company.companyEmail}</p>
              <p><strong>Headquarters:</strong> {detailData.company.headquarters || '—'}</p>
              <p><strong>Website:</strong> {detailData.company.website || '—'}</p>
              <p><strong>Jobs Posted:</strong> {detailData.jobs?.length || 0}</p>
              <p><strong>Recorded Placements:</strong> {detailData.placements?.length || 0}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Companies;

