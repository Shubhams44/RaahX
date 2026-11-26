import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Save, Upload } from 'lucide-react';
import api from '../../services/api';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import { resolveAssetUrl } from '../../utils/formatters';

const InstitutionSetup = () => {
  const { institution, setInstitution } = useInstitution();
  const { showToast } = useToast();
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    reset({
      institutionName: institution.institutionName || '',
      shortName: institution.shortName || '',
      affiliatedUniversity: institution.affiliatedUniversity || '',
      logoUrl: institution.logoUrl || '',
      contactEmail: institution.contactEmail || '',
      website: institution.website || '',
      activeAcademicYear: institution.activeAcademicYear || '2026-27',
      departmentsText: (institution.departments || []).join(', '),
      coursesText: (institution.courses || []).join(', '),
      allowMultipleOffers: institution.placementPolicy?.allowMultipleOffers ?? true,
      maxOffersPerStudent: institution.placementPolicy?.maxOffersPerStudent ?? 2,
      dreamPackageThresholdLpa: institution.placementPolicy?.dreamPackageThresholdLpa ?? 10
    });
  }, [institution, reset]);

  const onSubmit = async (values) => {
    try {
      const payload = {
        institutionName: values.institutionName,
        shortName: values.shortName,
        affiliatedUniversity: values.affiliatedUniversity,
        logoUrl: values.logoUrl,
        contactEmail: values.contactEmail,
        website: values.website,
        activeAcademicYear: values.activeAcademicYear,
        departments: values.departmentsText.split(',').map((s) => s.trim()).filter(Boolean),
        courses: values.coursesText.split(',').map((s) => s.trim()).filter(Boolean),
        placementPolicy: {
          allowMultipleOffers: Boolean(values.allowMultipleOffers),
          maxOffersPerStudent: Number(values.maxOffersPerStudent),
          dreamPackageThresholdLpa: Number(values.dreamPackageThresholdLpa)
        }
      };

      const { data } = await api.put('/institution', payload);
      setInstitution(data.data);
      showToast({
        type: 'success',
        title: 'Institution Configured',
        message: 'White-label branding and placement policies saved to MongoDB.'
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Update failed',
        message: error.response?.data?.message || 'Unable to save institution settings.'
      });
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);
      const { data } = await api.post('/institution/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setInstitution(data.data);
      showToast({ type: 'success', title: 'Logo Updated' });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Logo upload failed',
        message: error.response?.data?.message || 'Upload a PNG, JPG, or WEBP under 2 MB.'
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary">Institution White-Label Setup</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure any college or university identity, departments, courses, and multiple-offer rules.
        </p>
      </div>

      <div className="card-surface p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-slate-200 pb-6">
          {institution.logoUrl ? (
            <img
              src={resolveAssetUrl(institution.logoUrl)}
              alt="Institution logo"
              className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
              RX
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-secondary">Institution Logo</p>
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Institution Name</label>
              <input className="input-field" {...register('institutionName', { required: true })} />
            </div>
            <div>
              <label className="input-label">Short Name / Cell Label</label>
              <input className="input-field" {...register('shortName')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Affiliated University</label>
              <input className="input-field" {...register('affiliatedUniversity')} />
            </div>
            <div>
              <label className="input-label">Active Academic Year</label>
              <input className="input-field" {...register('activeAcademicYear')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Contact Email</label>
              <input type="email" className="input-field" {...register('contactEmail')} />
            </div>
            <div>
              <label className="input-label">Website</label>
              <input className="input-field" {...register('website')} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Departments (comma-separated)</label>
              <input className="input-field" {...register('departmentsText')} />
            </div>
            <div>
              <label className="input-label">Courses (comma-separated)</label>
              <input className="input-field" {...register('coursesText')} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-secondary">Institutional Placement Policy</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <label className="flex items-center gap-2 text-sm text-secondary">
                <input type="checkbox" {...register('allowMultipleOffers')} />
                Allow Multiple Offers
              </label>
              <div>
                <label className="input-label">Max Offers / Student</label>
                <input type="number" min={1} max={10} className="input-field" {...register('maxOffersPerStudent')} />
              </div>
              <div>
                <label className="input-label">Dream Package Threshold (LPA)</label>
                <input type="number" step="0.5" min={0} className="input-field" {...register('dreamPackageThresholdLpa')} />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {isSubmitting ? 'Saving Settings...' : 'Save Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default InstitutionSetup;

