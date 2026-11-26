import { useInstitution } from '../context/InstitutionContext';

const Footer = () => {
  const { institution } = useInstitution();

  return (
    <footer className="border-t border-slate-200 bg-white px-6 py-3.5 text-xs text-slate-500">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <span>
          {institution.institutionName} · Powered by <strong className="text-secondary">RaahX</strong>
        </span>
        <span>Academic Year {institution.activeAcademicYear || 'Active'}</span>
      </div>
    </footer>
  );
};

export default Footer;

