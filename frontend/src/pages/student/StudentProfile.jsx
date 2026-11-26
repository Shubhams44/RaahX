import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Plus, Trash2, Save } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

const StudentProfile = () => {
  const { refreshProfile } = useAuth();
  const { institution } = useInstitution();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [studentData, setStudentData] = useState(null);
  const [activeTab, setActiveTab] = useState('personal');

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting }
  } = useForm();

  const {
    fields: projectFields,
    append: appendProject,
    remove: removeProject
  } = useFieldArray({ control, name: 'projects' });

  const {
    fields: internshipFields,
    append: appendInternship,
    remove: removeInternship
  } = useFieldArray({ control, name: 'internships' });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/students/me');
        const s = data.data;
        setStudentData(s);
        reset({
          fullName: s.personalDetails?.fullName || '',
          phone: s.personalDetails?.phone || '',
          dob: s.personalDetails?.dob ? s.personalDetails.dob.slice(0, 10) : '',
          address: s.personalDetails?.address || '',

          institutionName: s.academicDetails?.institutionName || institution.institutionName || '',
          affiliatedUniversity: s.academicDetails?.affiliatedUniversity || institution.affiliatedUniversity || '',
          course: s.academicDetails?.course || '',
          department: s.academicDetails?.department || '',
          currentSemester: s.academicDetails?.currentSemester ?? 1,
          graduationYear: s.academicDetails?.graduationYear ?? 2026,
          tenthPercentage: s.academicDetails?.tenthPercentage ?? 0,
          twelvePercentage: s.academicDetails?.twelvePercentage ?? 0,
          diplomaPercentage: s.academicDetails?.diplomaPercentage ?? '',
          cgpa: s.academicDetails?.cgpa ?? 0,
          activeBacklogs: s.academicDetails?.activeBacklogs ?? 0,
          historyOfBacklogs: s.academicDetails?.historyOfBacklogs ?? 0,

          technicalSkillsText: (s.professionalDetails?.technicalSkills || []).join(', '),
          programmingLanguagesText: (s.professionalDetails?.programmingLanguages || []).join(', '),
          achievementsText: (s.professionalDetails?.achievements || []).join('\n'),
          linkedin: s.professionalDetails?.linkedin || '',
          github: s.professionalDetails?.github || '',
          portfolio: s.professionalDetails?.portfolio || '',
          projects: s.professionalDetails?.projects || [],
          internships: s.professionalDetails?.internships || []
        });
      } catch (error) {
        showToast({ type: 'error', title: 'Failed to load profile', message: error.response?.data?.message });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [institution, reset, showToast]);

  const splitCsv = (str) =>
    String(str || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const onSubmit = async (values) => {
    try {
      const payload = {
        personalDetails: {
          fullName: values.fullName,
          phone: values.phone,
          dob: values.dob || null,
          address: values.address
        },
        academicDetails: {
          institutionName: values.institutionName,
          affiliatedUniversity: values.affiliatedUniversity,
          course: values.course,
          department: values.department,
          currentSemester: Number(values.currentSemester),
          graduationYear: Number(values.graduationYear),
          tenthPercentage: Number(values.tenthPercentage),
          twelvePercentage: Number(values.twelvePercentage),
          diplomaPercentage: values.diplomaPercentage === '' ? null : Number(values.diplomaPercentage),
          cgpa: Number(values.cgpa),
          activeBacklogs: Number(values.activeBacklogs),
          historyOfBacklogs: Number(values.historyOfBacklogs)
        },
        professionalDetails: {
          technicalSkills: splitCsv(values.technicalSkillsText),
          programmingLanguages: splitCsv(values.programmingLanguagesText),
          achievements: String(values.achievementsText || '')
            .split('\n')
            .map((a) => a.trim())
            .filter(Boolean),
          linkedin: values.linkedin,
          github: values.github,
          portfolio: values.portfolio,
          projects: values.projects || [],
          internships: values.internships || []
        }
      };

      const { data } = await api.put('/students/me', payload);
      setStudentData(data.data);
      await refreshProfile();
      showToast({
        type: 'success',
        title: 'Profile Saved',
        message: `Profile completion is now ${data.data.profileCompletion}%`
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Save failed',
        message: error.response?.data?.errors?.[0]?.message || error.response?.data?.message
      });
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your profile..." />;
  }

  const tabs = [
    { id: 'personal', label: 'Personal Details' },
    { id: 'academic', label: 'Academic Details' },
    { id: 'professional', label: 'Skills, Projects & Links' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">My Student Profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            Enrollment: <strong>{studentData?.academicDetails?.enrollmentNumber}</strong> · Roll No:{' '}
            <strong>{studentData?.academicDetails?.rollNumber}</strong>
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-primary">
          Completion: {studentData?.profileCompletion ?? 0}%
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card-surface p-6 space-y-6">
        {activeTab === 'personal' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="input-label">Full Name</label>
              <input className="input-field" {...register('fullName', { required: true })} />
            </div>
            <div>
              <label className="input-label">Phone Number</label>
              <input className="input-field" {...register('phone')} />
            </div>
            <div>
              <label className="input-label">Date of Birth</label>
              <input type="date" className="input-field" {...register('dob')} />
            </div>
            <div className="sm:col-span-2">
              <label className="input-label">Address</label>
              <textarea rows={2} className="input-field" {...register('address')} />
            </div>
          </div>
        )}

        {activeTab === 'academic' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="input-label">Institution Name</label>
              <input className="input-field" {...register('institutionName')} />
            </div>
            <div>
              <label className="input-label">Affiliated University</label>
              <input className="input-field" {...register('affiliatedUniversity')} />
            </div>
            <div>
              <label className="input-label">Course</label>
              <select className="input-field" {...register('course')}>
                {(institution.courses || ['B.Tech', 'MCA', 'MBA']).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Department</label>
              <select className="input-field" {...register('department')}>
                {(institution.departments || ['CSE', 'IT', 'ECE']).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Current Semester</label>
              <input type="number" min={1} max={12} className="input-field" {...register('currentSemester')} />
            </div>
            <div>
              <label className="input-label">Graduation Year</label>
              <input type="number" className="input-field" {...register('graduationYear')} />
            </div>
            <div>
              <label className="input-label">10th Percentage</label>
              <input type="number" step="0.01" min={0} max={100} className="input-field" {...register('tenthPercentage')} />
            </div>
            <div>
              <label className="input-label">12th Percentage</label>
              <input type="number" step="0.01" min={0} max={100} className="input-field" {...register('twelvePercentage')} />
            </div>
            <div>
              <label className="input-label">Diploma % (Optional)</label>
              <input type="number" step="0.01" min={0} max={100} className="input-field" {...register('diplomaPercentage')} />
            </div>
            <div>
              <label className="input-label">CGPA (0 - 10)</label>
              <input type="number" step="0.01" min={0} max={10} className="input-field" {...register('cgpa')} />
            </div>
            <div>
              <label className="input-label">Active Backlogs</label>
              <input type="number" min={0} className="input-field" {...register('activeBacklogs')} />
            </div>
            <div>
              <label className="input-label">History of Backlogs</label>
              <input type="number" min={0} className="input-field" {...register('historyOfBacklogs')} />
            </div>
          </div>
        )}

        {activeTab === 'professional' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Technical Skills (comma-separated)</label>
                <input className="input-field" placeholder="React, Node.js, MongoDB, Docker" {...register('technicalSkillsText')} />
              </div>
              <div>
                <label className="input-label">Programming Languages (comma-separated)</label>
                <input className="input-field" placeholder="JavaScript, Python, Java, C++" {...register('programmingLanguagesText')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="input-label">LinkedIn URL</label>
                <input className="input-field" {...register('linkedin')} />
              </div>
              <div>
                <label className="input-label">GitHub URL</label>
                <input className="input-field" {...register('github')} />
              </div>
              <div>
                <label className="input-label">Portfolio URL</label>
                <input className="input-field" {...register('portfolio')} />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-secondary">Projects</span>
                <button
                  type="button"
                  onClick={() => appendProject({ title: '', description: '', repoUrl: '' })}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </button>
              </div>
              <div className="space-y-3">
                {projectFields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3">
                    <input
                      placeholder="Project Title"
                      className="input-field"
                      {...register(`projects.${index}.title`, { required: true })}
                    />
                    <input
                      placeholder="Repository URL"
                      className="input-field"
                      {...register(`projects.${index}.repoUrl`)}
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Short description"
                        className="input-field"
                        {...register(`projects.${index}.description`)}
                      />
                      <button
                        type="button"
                        onClick={() => removeProject(index)}
                        className="rounded-lg border border-red-200 px-2.5 text-danger hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-secondary">Internships</span>
                <button
                  type="button"
                  onClick={() => appendInternship({ company: '', role: '', duration: '' })}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Internship
                </button>
              </div>
              <div className="space-y-3">
                {internshipFields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3">
                    <input
                      placeholder="Company"
                      className="input-field"
                      {...register(`internships.${index}.company`, { required: true })}
                    />
                    <input
                      placeholder="Role"
                      className="input-field"
                      {...register(`internships.${index}.role`, { required: true })}
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Duration (e.g. 3 Months)"
                        className="input-field"
                        {...register(`internships.${index}.duration`)}
                      />
                      <button
                        type="button"
                        onClick={() => removeInternship(index)}
                        className="rounded-lg border border-red-200 px-2.5 text-danger hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="input-label">Achievements (one per line)</label>
              <textarea rows={3} className="input-field" {...register('achievementsText')} />
            </div>
          </div>
        )}

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            <Save className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StudentProfile;

