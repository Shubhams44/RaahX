import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  UserX,
  Building2,
  Briefcase,
  FileCheck2,
  Percent,
  IndianRupee,
  Trophy,
  Megaphone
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
import { useInstitution } from '../../context/InstitutionContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const AdminDashboard = () => {
  const { institution } = useInstitution();
  const [analytics, setAnalytics] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOverview = async () => {
      setLoading(true);
      setError('');
      try {
        const [analyticsRes, announcementsRes] = await Promise.all([
          api.get('/analytics/admin'),
          api.get('/announcements?limit=5')
        ]);
        setAnalytics(analyticsRes.data.data);
        setAnnouncements(announcementsRes.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load live dashboard analytics.');
      } finally {
        setLoading(false);
      }
    };

    loadOverview();
  }, []);

  if (loading) {
    return <LoadingSpinner label="Computing live MongoDB placement analytics..." />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-danger">
        {error}
      </div>
    );
  }

  const ov = analytics?.overview || {};
  const deptData = analytics?.departmentPlacements || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Admin / TPO Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live MongoDB metrics for <strong>{institution.institutionName}</strong> · Cycle{' '}
            {institution.activeAcademicYear}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/students" className="btn-secondary">
            Manage Students
          </Link>
          <Link to="/admin/companies" className="btn-primary">
            Manage Companies
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Students"
          value={ov.totalStudents ?? 0}
          subtitle={`${ov.verifiedStudents ?? 0} verified by TPO`}
          icon={Users}
          accent="primary"
        />
        <StatCard
          title="Placed Students"
          value={ov.placedStudents ?? 0}
          subtitle={`${ov.totalOffers ?? 0} recorded offer(s)`}
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          title="Unplaced Students"
          value={ov.unplacedStudents ?? 0}
          subtitle="Active eligible pool"
          icon={UserX}
          accent="warning"
        />
        <StatCard
          title="Registered Companies"
          value={ov.totalCompanies ?? 0}
          subtitle={`${ov.approvedCompanies ?? 0} approved · ${ov.pendingCompanies ?? 0} pending`}
          icon={Building2}
          accent="slate"
        />
        <StatCard
          title="Active Job Openings"
          value={ov.totalJobOpenings ?? 0}
          subtitle="Approved & open drives"
          icon={Briefcase}
          accent="primary"
        />
        <StatCard
          title="Total Applications"
          value={ov.totalApplications ?? 0}
          subtitle="Across all campus drives"
          icon={FileCheck2}
          accent="slate"
        />
        <StatCard
          title="Placement Percentage"
          value={`${ov.placementPercentage ?? 0}%`}
          subtitle="Placed / Total students"
          icon={Percent}
          accent="success"
        />
        <StatCard
          title="Average Package"
          value={`${ov.averagePackageLpa ?? 0} LPA`}
          subtitle="From recorded placements"
          icon={IndianRupee}
          accent="primary"
        />
        <StatCard
          title="Highest Package"
          value={`${ov.highestPackageLpa ?? 0} LPA`}
          subtitle="Top institutional offer"
          icon={Trophy}
          accent="warning"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-surface p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-secondary">Department-Wise Placement Breakdown</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Total registered students vs placed students per department
          </p>

          {deptData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              No student records in MongoDB yet. Add or register students to view live chart data.
            </div>
          ) : (
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} />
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

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              <h2 className="text-base font-bold text-secondary">Recent Announcements</h2>
            </div>
            <Link to="/admin/announcements" className="text-xs font-semibold text-primary hover:underline">
              Manage
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {announcements.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No announcements published yet.
              </p>
            ) : (
              announcements.map((item) => (
                <div key={item._id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-secondary line-clamp-1">{item.title}</p>
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{item.content}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">{formatDate(item.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
