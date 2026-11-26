import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { InstitutionProvider } from './context/InstitutionContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';
import { ROLE_HOME } from './utils/navigation';

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Students = lazy(() => import('./pages/admin/Students'));
const FacultyManagement = lazy(() => import('./pages/admin/FacultyManagement'));
const Companies = lazy(() => import('./pages/admin/Companies'));
const AdminJobs = lazy(() => import('./pages/admin/Jobs'));
const AdminApplications = lazy(() => import('./pages/admin/Applications'));
const AdminInterviews = lazy(() => import('./pages/admin/Interviews'));
const Announcements = lazy(() => import('./pages/admin/Announcements'));
const Reports = lazy(() => import('./pages/admin/Reports'));
const InstitutionSetup = lazy(() => import('./pages/admin/InstitutionSetup'));

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentProfile = lazy(() => import('./pages/student/StudentProfile'));
const BrowseJobs = lazy(() => import('./pages/student/BrowseJobs'));
const MyApplications = lazy(() => import('./pages/student/MyApplications'));
const ApplicationDetails = lazy(() => import('./pages/student/ApplicationDetails'));
const MyInterviews = lazy(() => import('./pages/student/MyInterviews'));
const ResumeManagement = lazy(() => import('./pages/student/ResumeManagement'));
const AptitudePrep = lazy(() => import('./pages/student/AptitudePrep'));

const CompanyDashboard = lazy(() => import('./pages/company/CompanyDashboard'));
const CompanyProfile = lazy(() => import('./pages/company/CompanyProfile'));
const ManageJobs = lazy(() => import('./pages/company/ManageJobs'));
const Applicants = lazy(() => import('./pages/company/Applicants'));
const RecruiterInterviews = lazy(() => import('./pages/company/RecruiterInterviews'));

const FacultyDashboard = lazy(() => import('./pages/faculty/FacultyDashboard'));
const AssignedStudents = lazy(() => import('./pages/faculty/AssignedStudents'));
const StudentPerformance = lazy(() => import('./pages/faculty/StudentPerformance'));

const RootRedirect = () => {
  const { isAuthenticated, isBootstrapping, user } = useAuth();
  if (isBootstrapping) {
    return <LoadingSpinner fullScreen label="Initializing RaahX..." />;
  }
  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
  }
  return <Navigate to="/login" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <InstitutionProvider>
          <AuthProvider>
            <Suspense fallback={<LoadingSpinner fullScreen label="Loading module..." />}>
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ForgotPassword />} />

                {/* Admin / TPO Routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/admin" element={<DashboardLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="students" element={<Students />} />
                    <Route path="faculty" element={<FacultyManagement />} />
                    <Route path="companies" element={<Companies />} />
                    <Route path="jobs" element={<AdminJobs />} />
                    <Route path="applications" element={<AdminApplications />} />
                    <Route path="interviews" element={<AdminInterviews />} />
                    <Route path="announcements" element={<Announcements />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="institution" element={<InstitutionSetup />} />
                  </Route>
                </Route>

                {/* Student Routes */}
                <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                  <Route path="/student" element={<DashboardLayout />}>
                    <Route index element={<StudentDashboard />} />
                    <Route path="profile" element={<StudentProfile />} />
                    <Route path="jobs" element={<BrowseJobs />} />
                    <Route path="applications" element={<MyApplications />} />
                    <Route path="applications/:id" element={<ApplicationDetails />} />
                    <Route path="interviews" element={<MyInterviews />} />
                    <Route path="resume" element={<ResumeManagement />} />
                    <Route path="aptitude" element={<AptitudePrep />} />
                  </Route>
                </Route>

                {/* Company / Recruiter Routes */}
                <Route element={<ProtectedRoute allowedRoles={['company']} />}>
                  <Route path="/company" element={<DashboardLayout />}>
                    <Route index element={<CompanyDashboard />} />
                    <Route path="profile" element={<CompanyProfile />} />
                    <Route path="jobs" element={<ManageJobs />} />
                    <Route path="applicants" element={<Applicants />} />
                    <Route path="interviews" element={<RecruiterInterviews />} />
                  </Route>
                </Route>

                {/* Faculty Routes */}
                <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
                  <Route path="/faculty" element={<DashboardLayout />}>
                    <Route index element={<FacultyDashboard />} />
                    <Route path="students" element={<AssignedStudents />} />
                    <Route path="performance" element={<StudentPerformance />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </InstitutionProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
