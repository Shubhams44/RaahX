import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { GraduationCap, Building2, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useInstitution } from '../../context/InstitutionContext';
import { useToast } from '../../context/ToastContext';
import { ROLE_HOME } from '../../utils/navigation';
import PublicHeader from '../../components/PublicHeader';
import Footer from '../../components/Footer';

const Register = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, register: registerAccount } = useAuth();
  const { institution } = useInstitution();
  const { showToast } = useToast();
  const [role, setRole] = useState('student');
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    defaultValues: {
      course: institution.courses?.[0] || 'B.Tech',
      department: institution.departments?.[0] || 'CSE',
      graduationYear: new Date().getFullYear() + 1,
      cgpa: ''
    }
  });

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  }

  const onSubmit = async (values) => {
    setApiError('');
    try {
      const payload =
        role === 'student'
          ? {
              role: 'student',
              name: values.name,
              email: values.email,
              password: values.password,
              phone: values.phone,
              institutionName: values.institutionName || institution.institutionName,
              enrollmentNumber: values.enrollmentNumber,
              rollNumber: values.rollNumber,
              course: values.course,
              department: values.department,
              graduationYear: Number(values.graduationYear),
              cgpa: values.cgpa ? Number(values.cgpa) : 0
            }
          : {
              role: 'company',
              name: values.name,
              email: values.email,
              password: values.password,
              companyName: values.companyName,
              companyEmail: values.companyEmail,
              industry: values.industry,
              website: values.website,
              headquarters: values.headquarters,
              hrContactPhone: values.hrContactPhone
            };

      const data = await registerAccount(payload);
      showToast({
        type: 'success',
        title: 'Registration complete',
        message:
          role === 'company'
            ? 'Company registered. Pending Admin/TPO verification.'
            : 'Welcome to RaahX!'
      });
      navigate(ROLE_HOME[data.user.role] || '/', { replace: true });
    } catch (error) {
      const fieldErr = error.response?.data?.errors?.[0]?.message;
      setApiError(fieldErr || error.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-secondary">
      <PublicHeader />
      <main className="flex flex-1 flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-secondary">
            Register on {institution.institutionName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create your Student or Company Recruiter account on RaahX
          </p>
        </div>

        <div className="card-surface p-6 sm:p-8">
          <div className="mb-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                role === 'student'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-slate-600 hover:text-secondary'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Student
            </button>
            <button
              type="button"
              onClick={() => setRole('company')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                role === 'company'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-slate-600 hover:text-secondary'
              }`}
            >
              <Building2 className="h-4 w-4" />
              Company / Recruiter
            </button>
          </div>

          {apiError && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">
                  {role === 'company' ? 'HR / Recruiter Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Enter full name"
                  {...register('name', { required: 'Full name is required', minLength: 2 })}
                />
                {errors.name && <p className="mt-1 text-xs text-danger">{errors.name.message}</p>}
              </div>

              <div>
                <label className="input-label">Account Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="name@example.edu"
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
              </div>
            </div>

            <div>
              <label className="input-label">Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="Min 8 chars, uppercase, lowercase & number"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'At least 8 characters' }
                })}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            {role === 'student' ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Enrollment Number</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. ENR2026001"
                      {...register('enrollmentNumber', { required: 'Enrollment number is required' })}
                    />
                    {errors.enrollmentNumber && (
                      <p className="mt-1 text-xs text-danger">{errors.enrollmentNumber.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="input-label">Roll Number</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. CS26001"
                      {...register('rollNumber', { required: 'Roll number is required' })}
                    />
                    {errors.rollNumber && (
                      <p className="mt-1 text-xs text-danger">{errors.rollNumber.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="input-label">Course</label>
                    <select className="input-field" {...register('course', { required: true })}>
                      {(institution.courses || ['B.Tech', 'MCA', 'MBA']).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label">Department</label>
                    <select className="input-field" {...register('department', { required: true })}>
                      {(institution.departments || ['CSE', 'IT', 'ECE']).map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="input-label">Graduation Year</label>
                    <input
                      type="number"
                      className="input-field"
                      {...register('graduationYear', { required: 'Required', min: 2000, max: 2100 })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Current CGPA (0 - 10)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input-field"
                      placeholder="e.g. 8.50"
                      {...register('cgpa', { min: 0, max: 10 })}
                    />
                  </div>
                  <div>
                    <label className="input-label">Phone Number</label>
                    <input type="text" className="input-field" placeholder="+91 ..." {...register('phone')} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Company Name</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Acme Tech Pvt Ltd"
                      {...register('companyName', { required: 'Company name is required' })}
                    />
                    {errors.companyName && (
                      <p className="mt-1 text-xs text-danger">{errors.companyName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="input-label">Official Company Email</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="careers@company.com"
                      {...register('companyEmail', { required: 'Company email is required' })}
                    />
                    {errors.companyEmail && (
                      <p className="mt-1 text-xs text-danger">{errors.companyEmail.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Industry</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Cloud & Software"
                      {...register('industry', { required: 'Industry is required' })}
                    />
                    {errors.industry && (
                      <p className="mt-1 text-xs text-danger">{errors.industry.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="input-label">Headquarters</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Bengaluru"
                      {...register('headquarters')}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="input-label">Website</label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://company.com"
                      {...register('website')}
                    />
                  </div>
                  <div>
                    <label className="input-label">HR Phone</label>
                    <input type="text" className="input-field" {...register('hrContactPhone')} />
                  </div>
                </div>
              </>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5">
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </div>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Register;

