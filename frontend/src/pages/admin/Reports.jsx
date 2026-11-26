import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Trophy, IndianRupee, Percent, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const PIE_COLORS = ['#16A34A', '#DC2626', '#2563EB', '#94A3B8'];

const Reports = () => {
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState('department');
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    const loadAnalytics = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/analytics/admin');
        setAnalytics(data.data);
      } catch (error) {
        showToast({ type: 'error', title: 'Load failed', message: error.response?.data?.message });
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, [showToast]);

  const handleExport = async (format) => {
    setDownloading(format);
    try {
      const response = await api.get('/analytics/export', {
        params: { type: reportType, format },
        responseType: 'blob'
      });
      const mime = format === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;';
      const url = URL.createObjectURL(new Blob([response.data], { type: mime }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `raahx-${reportType}-report.${format}`;
      link.click();
      URL.revokeObjectURL(url);
      showToast({ type: 'success', title: `${format.toUpperCase()} Report Exported` });
    } catch {
      showToast({ type: 'error', title: 'Export failed' });
    } finally {
      setDownloading('');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Aggregating placement statistics & charts..." />;
  }

  const ov = analytics?.overview || {};
  const deptData = analytics?.departmentPlacements || [];
  const companyData = analytics?.companyRecruitment || [];
  const yearlyData = analytics?.yearlyPlacements || [];
  const pieData = (analytics?.selectedVsRejected || []).filter((d) => d.value > 0);
  const trendsData = analytics?.applicationTrends || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-secondary">Placement Analytics & Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive MongoDB insights and downloadable institutional placement reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="input-field w-auto"
          >
            <option value="department">Department-Wise Report</option>
            <option value="company">Company-Wise Report</option>
            <option value="yearly">Yearly Placement Report</option>
          </select>
          <button
            type="button"
            disabled={downloading === 'csv'}
            onClick={() => handleExport('csv')}
            className="btn-secondary"
          >
            <FileSpreadsheet className="h-4 w-4 text-success" />
            {downloading === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            disabled={downloading === 'pdf'}
            onClick={() => handleExport('pdf')}
            className="btn-primary"
          >
            <FileText className="h-4 w-4" />
            {downloading === 'pdf' ? 'Generating...' : 'Export PDF'}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Placement Percentage"
          value={`${ov.placementPercentage ?? 0}%`}
          subtitle={`${ov.placedStudents ?? 0} of ${ov.totalStudents ?? 0} students`}
          icon={Percent}
          accent="success"
        />
        <StatCard
          title="Highest Package"
          value={`${ov.highestPackageLpa ?? 0} LPA`}
          subtitle="Peak institutional offer"
          icon={Trophy}
          accent="warning"
        />
        <StatCard
          title="Average Package"
          value={`${ov.averagePackageLpa ?? 0} LPA`}
          subtitle="Mean across all offers"
          icon={IndianRupee}
          accent="primary"
        />
        <StatCard
          title="Median Package"
          value={`${ov.medianPackageLpa ?? 0} LPA`}
          subtitle={`${ov.totalOffers ?? 0} total offers`}
          icon={TrendingUp}
          accent="slate"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-secondary">Department-Wise Placements</h2>
          <div className="mt-4 h-72 w-full">
            {deptData.length === 0 ? (
              <p className="py-24 text-center text-xs text-slate-500">No department data available yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" name="Total" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="placed" name="Placed" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-secondary">Company-Wise Recruitment</h2>
          <div className="mt-4 h-72 w-full">
            {companyData.length === 0 ? (
              <p className="py-24 text-center text-xs text-slate-500">No company recruitment offers recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="companyName" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="hiredCount" name="Students Hired" fill="#16A34A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-secondary">Selected vs Rejected Candidates</h2>
          <div className="mt-4 h-72 w-full">
            {pieData.length === 0 ? (
              <p className="py-24 text-center text-xs text-slate-500">No applications recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95} label>
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-secondary">Application Trends & Year-Wise Rate</h2>
          <div className="mt-4 h-72 w-full">
            {trendsData.length === 0 && yearlyData.length === 0 ? (
              <p className="py-24 text-center text-xs text-slate-500">No trend data available yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendsData.length > 0 ? trendsData : yearlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey={trendsData.length > 0 ? 'period' : 'year'} tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  {trendsData.length > 0 ? (
                    <>
                      <Line type="monotone" dataKey="applications" name="Applications" stroke="#2563EB" strokeWidth={2} />
                      <Line type="monotone" dataKey="selected" name="Selected" stroke="#16A34A" strokeWidth={2} />
                    </>
                  ) : (
                    <>
                      <Line type="monotone" dataKey="total" name="Total" stroke="#94A3B8" strokeWidth={2} />
                      <Line type="monotone" dataKey="placed" name="Placed" stroke="#2563EB" strokeWidth={2} />
                    </>
                  )}
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="card-surface p-5 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-secondary">Year-Wise Placement Summary</h3>
          <p className="text-xs text-slate-500">
            {yearlyData.length > 0
              ? yearlyData.map((y) => `${y.year}: ${y.placed}/${y.total} (${y.placementRate}%)`).join(' · ')
              : 'No graduation year cohorts yet.'}
          </p>
        </div>
        <button type="button" onClick={() => handleExport('pdf')} className="btn-secondary text-xs">
          <Download className="h-3.5 w-3.5" /> Quick PDF
        </button>
      </div>
    </div>
  );
};

export default Reports;

