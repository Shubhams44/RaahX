import { useInstitution } from '../context/InstitutionContext';

const Footer = () => {
  const { institution } = useInstitution();

  return (
    <footer className="border-t border-slate-200 bg-white px-4 py-4 text-xs text-slate-600 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center md:flex-row md:text-left">
        <div className="space-y-0.5">
          <p className="font-semibold text-secondary">
            Developed &amp; Maintained By: SHUBHAM SHARMA | SHAGUN | CSE – Section 26
          </p>
          <p className="font-medium text-slate-600">Full Stack Development Team</p>
        </div>

        <div className="space-y-0.5 md:text-right">
          <p className="font-semibold text-secondary">
            © 2026 ABESEC Ghaziabad. All Rights Reserved.
          </p>
          <p className="text-[11px] text-slate-500">
            {institution.institutionName} · Powered by <strong className="text-secondary">RaahX</strong> · Academic Year{' '}
            {institution.activeAcademicYear || 'Active'}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
