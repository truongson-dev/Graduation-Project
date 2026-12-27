import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

type PageBackButtonProps = { label?: string } & (
  | { to: string; onClick?: never }
  | { to?: never; onClick: () => void }
);

export function PageBackButton({ label = 'Quay lại', to, onClick }: PageBackButtonProps) {
  const className =
    'inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600';
  const icon = <ArrowLeft className="size-5" strokeWidth={1.8} aria-hidden="true" />;

  return to ? (
    <Link to={to} className={className} aria-label={label} title={label}>
      {icon}
    </Link>
  ) : (
    <button type="button" className={className} onClick={onClick} aria-label={label} title={label}>
      {icon}
    </button>
  );
}
