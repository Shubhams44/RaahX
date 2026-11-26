const STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  placed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cleared: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-amber-50 text-amber-700 border-amber-200',
  assessment: 'bg-amber-50 text-amber-700 border-amber-200',
  rescheduled: 'bg-amber-50 text-amber-700 border-amber-200',

  applied: 'bg-blue-50 text-blue-700 border-blue-200',
  shortlisted: 'bg-blue-50 text-blue-700 border-blue-200',
  interview_scheduled: 'bg-blue-50 text-blue-700 border-blue-200',

  rejected: 'bg-red-50 text-red-700 border-red-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  absent: 'bg-red-50 text-red-700 border-red-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
  unplaced: 'bg-slate-100 text-slate-700 border-slate-200'
};

const formatStatusText = (value) =>
  String(value || 'unknown')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {formatStatusText(status)}
    </span>
  );
};

export default StatusBadge;

