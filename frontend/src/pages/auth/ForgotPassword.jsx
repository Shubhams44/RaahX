import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Mail, KeyRound } from 'lucide-react';
import authService from '../../services/authService';
import PublicHeader from '../../components/PublicHeader';
import Footer from '../../components/Footer';

const ForgotPassword = () => {
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get('token') || '';
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm();

  const onRequestReset = async ({ email }) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await authService.forgotPassword(email);
      setStatusMsg(res.message);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Unable to process request.');
    }
  };

  const onResetPassword = async ({ password }) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await authService.resetPassword({ token: resetToken, password });
      setStatusMsg(res.message);
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Unable to reset password.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-secondary">
      <PublicHeader />
      <main className="flex flex-1 flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-md">
        <div className="card-surface p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary-light p-2.5 text-primary">
              {resetToken ? <KeyRound className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="text-lg font-bold text-secondary">
                {resetToken ? 'Set a New Password' : 'Forgot Password'}
              </h1>
              <p className="text-xs text-slate-500">
                {resetToken
                  ? 'Enter your new secure password below.'
                  : 'We will email reset instructions if an account exists.'}
              </p>
            </div>
          </div>

          {statusMsg && (
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-success">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
              {errorMsg}
            </div>
          )}

          {resetToken ? (
            <form onSubmit={handleSubmit(onResetPassword)} className="space-y-4">
              <div>
                <label className="input-label">New Password</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="Min 8 chars, uppercase, lowercase & number"
                  {...register('password', { required: 'New password is required', minLength: 8 })}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
                )}
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? 'Updating...' : 'Reset Password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onRequestReset)} className="space-y-4">
              <div>
                <label className="input-label">Registered Email</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="you@institution.edu"
                  {...register('email', { required: 'Email is required' })}
                />
                {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-200 pt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Sign In
            </Link>
          </div>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ForgotPassword;

