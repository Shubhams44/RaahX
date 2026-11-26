import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Award,
  UserX,
  GraduationCap,
  ClipboardCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const FacultyDashboard = () => {
  const { user, profile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/analytics/faculty');
        setAnalytics(data.data);
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading faculty analytics..." />;
  }

  const ov = analytics?.overview || {};
  const deptPerf = analytics?.departmentPerformance || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Faculty Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile?.fullName || user?.name} · {profile?.designation} ({profile?.department})
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/faculty/students" className="btn-secondary">
            Assigned Students
          </Link>
          <Link to="/faculty/performance" className="btn-primary">
            Update Evaluations
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Assigned Students"
          value={ov.assignedStudents ?? 0}
          subtitle="Assigned by TPO"
          icon={Users}
          accent="primary"
        />
        <StatCard
          title="Eligible Students"
          value={ov.eligibleStudents ?? 0}
          subtitle="Verified with 0 active backlogs"
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          title="Placed Students"
          value={ov.placedStudents ?? 0}
          subtitle="From assigned cohort"
          icon={Award}
          accent="success"
        />
        <StatCard
          title="Unplaced Students"
          value={ov.unplacedStudents ?? 0}
          subtitle="Active mentoring pool"
          icon={UserX}
          accent="warning"
        />
        <StatCard
          title="Average CGPA"
          value={ov.averageCgpa ?? 0}
          subtitle="Assigned cohort mean"
          icon={GraduationCap}
          accent="slate"
        />
        <StatCard
          title="Aptitude Performance"
          value={`${ov.aptitudePerformance ?? 0}%`}
          subtitle={`Mock Interview Avg: ${ov.mockInterviewAverage ?? 0}/100`}
          icon={ClipboardCheck}
          accent="primary"
        />
      </div>

      <div className="card-surface p-5">
        <h2 className="text-base font-bold text-secondary">
          Department Performance ({analytics?.department || profile?.department})
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Batch-wise student totals vs placements in your department
        </p>

        {deptPerf.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-sm text-slate-500">
            No department records found yet.
          </div>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptPerf} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="graduationYear" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total Students" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="placed" name="Placed Students" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default FacultyDashboard;
