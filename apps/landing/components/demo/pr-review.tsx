import { cn } from '@/lib/utils';

export interface PrReviewProps {
  className?: string;
}

const diffLines = [
  { type: 'context' as const, num: 4, content: 'const DEFAULT_ROUTE_OPTIONS = { maxSpeed: 120 };' },
  { type: 'old' as const, num: 5, content: 'export function planRoute(dest, opts) {' },
  { type: 'old' as const, num: 6, content: '  return planner.compute({...DEFAULT_ROUTE_OPTIONS, ...opts});' },
  { type: 'new' as const, num: 6, content: '  return planner.compute(Object.assign(DEFAULT_ROUTE_OPTIONS, opts));' },
  { type: 'context' as const, num: 7, content: '}' },
];

function PrReview({ className }: PrReviewProps) {
  return (
    <div className={cn('flex h-full flex-col overflow-auto p-4', className)}>
      {/* Bot header */}
      <div className="mb-3 flex items-baseline gap-1.5 text-[13px]">
        <span className="font-semibold text-theme-text">devrefract</span>
        <span className="rounded-full border border-theme-border-02 px-1.5 py-0.5 text-[10px] leading-tight text-theme-text-ter/70">
          bot
        </span>
        <span className="text-theme-text-ter/60">reviewed 1 hour ago</span>
      </div>

      {/* File header */}
      <div className="mb-2 rounded bg-theme-card-02-hex px-3 py-1.5 font-['var(--font-mono)'] text-[13px] text-theme-text">
        src/routing/route.ts
      </div>

      {/* Diff */}
      <div className="mb-3">
        {diffLines.map((line, i) => (
          <div key={i} className="flex">
            <div className="flex-shrink-0 w-8 min-w-[2rem] px-1 py-0.5 text-right select-none tabular-nums text-theme-text-ter/40">
              {line.num}
            </div>
            <div
              className="flex-shrink-0 w-6 px-1 py-0.5 text-center select-none"
              style={{
                color: line.type === 'old'
                  ? 'var(--color-theme-product-ansi-red)'
                  : line.type === 'new'
                    ? 'var(--color-theme-product-ansi-green)'
                    : 'transparent',
              }}
            >
              {line.type === 'old' ? '-' : line.type === 'new' ? '+' : ''}
            </div>
            <div
              className="flex-1 min-w-0 whitespace-pre px-1 py-0.5 pr-3 font-['var(--font-mono)'] text-[13px]"
              style={{
                background: line.type === 'old'
                  ? 'var(--color-theme-product-removed-line-background)'
                  : line.type === 'new'
                    ? 'var(--color-theme-product-inserted-line-background)'
                    : 'transparent',
                color: line.type === 'old'
                  ? 'var(--color-theme-product-ansi-red)'
                  : line.type === 'new'
                    ? 'var(--color-theme-product-ansi-green)'
                    : 'var(--color-theme-text)',
              }}
            >
              {line.content}
            </div>
          </div>
        ))}
      </div>

      {/* Bug comment */}
      <h4 className="mb-1.5 text-[15px] font-semibold leading-snug text-theme-text">
        Route settings leak between riders
      </h4>
      <p className="text-[13px] leading-relaxed text-theme-text">
        Using{' '}
        <code className="rounded bg-theme-card-02-hex px-1 py-0.5 text-[12px] font-berkeleymono">
          Object.assign
        </code>{' '}
        mutates the shared{' '}
        <code className="rounded bg-theme-card-02-hex px-1 py-0.5 text-[12px] font-berkeleymono">
          DEFAULT_ROUTE_OPTIONS
        </code>{' '}
        object in place. This causes settings to leak between riders.
      </p>

      {/* Reaction */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-theme-border-02 bg-theme-card-02-hex px-2 py-0.5 text-[12px] transition-all hover:bg-theme-card-03-hex active:scale-95"
        >
          <span>❤️</span>
          <span className="tabular-nums text-theme-text-ter">3</span>
        </button>
      </div>
    </div>
  );
}

export { PrReview };
