import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Save, Upload } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { resolveAssetUrl } from '../../utils/formatters';

const CompanyProfile = () => {
  const { refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/companies/me');
        const c = data.data;
        setCompany(c);
        reset({
          companyName: c.companyName || '',
          industry: c.industry || '',
          website: c.website || '',
          headquarters: c.headquarters || '',
          description: c.description || '',
          hrName: c.hrContact?.name || '',
          hrPhone: c.hrContact?.phone || '',
          hrDesignation: c.hrContact?.designation || ''
        });
      } catch (error) {
        showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [reset, showToast]);

  const onSubmit = async (values) => {
    try {
      const { data } = await api.put('/companies/me', {
        companyName: values.companyName,
        industry: values.industry,
        website: values.website,
        headquarters: values.headquarters,
        description: values.description,
        hrContact: {
          name: values.hrName,
          phone: values.hrPhone,
          designation: values.hrDesignation
        }
      });
      setCompany(data.data);
      await refreshProfile();
      showToast({ type: 'success', title: 'Company Profile Updated' });
    } catch (error) {
      showToast({ type: 'error', title: 'Save failed', message: error.response?.data?.message });
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const { data } = await api.post('/companies/me/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setCompany(data.data);
      await refreshProfile();
      showToast({ type: 'success', title: 'Company Logo Uploaded' });
    } catch (error) {
      showToast({ type: 'error', title: 'Logo upload failed', message: error.response?.data?.message });
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading company profile..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Company Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Official Email: <strong>{company?.companyEmail}</strong>
        </p>
      </div>

      <div className="card-surface p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-200 pb-6">
          {company?.logoUrl ? (
            <img
              src={resolveAssetUrl(company.logoUrl)}
              alt={company.companyName}
              className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary-light text-lg font-bold text-primary">
              {company?.companyName?.charAt(0)?.toUpperCase() || 'C'}
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-secondary">Company Logo</p>
            <p className="text-xs text-slate-500">PNG, JPG, or WEBP (max 2 MB)</p>
            <label className="btn-secondary mt-2 cursor-pointer text-xs">
              <Upload className="h-3.5 w-3.5" />
              {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Company Name</label>
              <input className="input-field" {...register('companyName', { required: true })} />
            </div>
            <div>
              <label className="input-label">Industry</label>
              <input className="input-field" {...register('industry', { required: true })} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Website</label>
              <input className="input-field" {...register('website')} />
            </div>
            <div>
              <label className="input-label">Headquarters</label>
              <input className="input-field" {...register('headquarters')} />
            </div>
          </div>

          <div>
            <label className="input-label">About Company</label>
            <textarea rows={3} className="input-field" {...register('description')} />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="input-label">HR Contact Name</label>
              <input className="input-field" {...register('hrName')} />
            </div>
            <div>
              <label className="input-label">HR Phone</label>
              <input className="input-field" {...register('hrPhone')} />
            </div>
            <div>
              <label className="input-label">HR Designation</label>
              <input className="input-field" {...register('hrDesignation')} />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Saving...' : 'Save Company Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompanyProfile;

