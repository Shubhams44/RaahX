import { Link, useLocation } from 'react-router-dom';
import { useInstitution } from '../context/InstitutionContext';
import { resolveAssetUrl } from '../utils/formatters';

const PublicHeader = () => {
  const { institution } = useInstitution();
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/login" className="flex min-w-0 items-center gap-2.5">
          {institution.logoUrl ? (
            <img
              src={resolveAssetUrl(institution.logoUrl)}
              alt={institution.institutionName || 'ABESEC Ghaziabad'}
              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
              RX
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-bold leading-tight text-secondary">RaahX</span>
              <span className="inline-flex shrink-0 items-center rounded-md border border-primary/20 bg-primary-light px-2 py-0.5 text-[11px] font-semibold text-primary">
                ABESEC Ghaziabad
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {institution.institutionName && institution.institutionName !== 'ABESEC Ghaziabad'
                ? `${institution.institutionName} · Placement Portal`
                : 'Institutional Placement Management Platform'}
            </p>
          </div>
        </Link>

        <nav className="flex shrink-0 items-center gap-2">
          <Link
            to="/login"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              pathname === '/login'
                ? 'bg-primary-light text-primary'
                : 'text-slate-600 hover:bg-slate-100 hover:text-secondary'
            }`}
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              pathname === '/register'
                ? 'bg-primary text-white'
                : 'border border-slate-200 bg-white text-secondary hover:bg-slate-50'
            }`}
          >
            Register
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default PublicHeader;
