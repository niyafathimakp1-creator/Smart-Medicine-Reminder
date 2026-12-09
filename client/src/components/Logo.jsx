import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { cn } from '../lib/utils';

export function Logo({ to = '/', size = 'md', showWordmark = true, className }) {
  const markSizes = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-9 w-9 rounded-xl',
    lg: 'h-11 w-11 rounded-2xl',
  };
  const iconSizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' };
  const textSizes = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' };

  const content = (
    <>
      <span
        className={cn(
          'relative flex shrink-0 items-center justify-center bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow',
          markSizes[size],
        )}
        aria-hidden="true"
      >
        <Plus className={cn(iconSizes[size], 'stroke-[2.5]')} />
        <span className="absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full bg-sky-200" />
      </span>
      {showWordmark ? (
        <span className={cn('font-bold tracking-tight text-slate-900', textSizes[size])}>
          Medi<span className="text-brand-600">Track</span>
        </span>
      ) : null}
    </>
  );

  if (!to) return <span className={cn('flex items-center gap-2.5', className)}>{content}</span>;

  return (
    <Link to={to} className={cn('flex items-center gap-2.5', className)} aria-label="MediTrack home">
      {content}
    </Link>
  );
}
