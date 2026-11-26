import { Layers } from 'lucide-react';

const ModulePendingNotice = ({ title, phase, description }) => {
  return (
    <div className="card-surface p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light text-primary">
        <Layers className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-secondary">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{description}</p>
      <span className="mt-4 inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-primary">
        Scheduled for {phase}
      </span>
    </div>
  );
};

export default ModulePendingNotice;

