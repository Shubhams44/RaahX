const ACCENT_MAP = {
  primary: 'bg-blue-50 text-primary',
  success: 'bg-emerald-50 text-success',
  warning: 'bg-amber-50 text-warning',
  danger: 'bg-red-50 text-danger',
  slate: 'bg-slate-100 text-secondary'
};

const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'primary' }) => {
  return (
    <div className="card-surface p-5 transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-secondary">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ${ACCENT_MAP[accent] || ACCENT_MAP.primary}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;

