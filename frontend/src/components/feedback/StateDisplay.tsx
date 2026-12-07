import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '../forms/Button';

export function CollectionGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading collection preview"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
    >
      <span className="visually-hidden">Loading collection items...</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-border bg-paper p-3">
          <div className="hv-skeleton aspect-[3/4] w-full rounded-xl" />
          <div className="mt-4 space-y-2.5 px-1 pb-2">
            <div className="hv-skeleton h-3 w-24 rounded-full" />
            <div className="hv-skeleton h-5 w-4/5 rounded-full" />
            <div className="hv-skeleton h-3 w-1/2 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-paper/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-antique-gold/40 bg-ivory text-maroon">
        <Sparkles aria-hidden="true" className="h-5 w-5" />
      </div>
      <h3 className="font-serif text-2xl font-medium text-charcoal">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load preview',
  description,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-error/30 bg-paper px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error/10 text-error">
        <AlertTriangle aria-hidden="true" className="h-5 w-5" />
      </div>
      <h3 className="font-serif text-2xl font-medium text-charcoal">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-6" onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  );
}
