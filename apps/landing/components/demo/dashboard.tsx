import { cn } from '@/lib/utils';

export interface DashboardProps {
  className?: string;
}

function Dashboard({ className }: DashboardProps) {
  return (
    <div className={cn('flex h-full', className)}>
      {/* Sidebar */}
      <div className="flex w-48 shrink-0 flex-col border-r border-theme-border-02 bg-theme-product-chrome p-3">
        <div className="mb-4 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" className="text-theme-text">
            <rect x="2" y="2" width="6" height="6" rx="1" />
            <rect x="10" y="2" width="6" height="6" rx="1" />
            <rect x="2" y="10" width="6" height="6" rx="1" />
            <rect x="10" y="10" width="6" height="6" rx="1" />
          </svg>
          <span className="type-product-sm-medium text-theme-text-sec">DevRefract</span>
        </div>

        <div className="mb-3">
          <p className="type-product-sm-medium mb-1 px-2 text-theme-text-ter">This Week</p>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 bg-theme-card-hover-hex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            <span className="type-product-sm text-theme-text truncate"
              style={{ maskImage: 'linear-gradient(to right, black 80%, transparent 100%)' }}>
              Persona onboarding flow
            </span>
          </button>
        </div>

        <div>
          <p className="type-product-sm-medium mb-1 px-2 text-theme-text-ter">This Month</p>
          {['Migrate auth', 'Rewrite queries', 'Add tests', 'Port utils', 'Build CLI'].map((name) => (
            <button
              key={name}
              type="button"
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 hover:bg-theme-card-hover-hex/60"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-theme-border-02" />
              <span className="type-product-sm text-theme-text-sec truncate"
                style={{ maskImage: 'linear-gradient(to right, black 80%, transparent 100%)' }}>
                {name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-auto p-4">
        <div className="mb-4">
          <p className="type-product-base font-medium text-theme-text">Persona onboarding flow</p>
        </div>

        {/* Chat message */}
        <div className="mb-3 max-w-[80%] self-end rounded-[var(--radius-lg)] border border-theme-border-02 bg-theme-card-02-hex px-2 py-2.5">
          <p className="type-product-base text-theme-text">let&apos;s build an onboarding flow for new users</p>
        </div>

        {/* Agent response */}
        <div className="type-product-base text-theme-text-sec">
          <p>I&apos;ll create a multi-step onboarding with persona selection and guided setup.</p>
        </div>

        {/* Bottom bar */}
        <div className="mt-auto border-t border-theme-border-02 pt-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              className="type-product-sm flex cursor-pointer items-center gap-0.5 rounded-md bg-transparent py-0.75 text-theme-text-sec transition-colors hover:text-theme-text"
            >
              <span>Composer 2.5</span>
              <svg width="14" height="14" viewBox="0 0 14 14" className="h-3 w-3 opacity-60">
                <path d="M7.00342 9.62646C6.86377 9.62646 6.74023 9.57275 6.63818 9.4707L2.48096 5.2168..." fill="currentColor" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Send"
              className="flex h-5 w-5 items-center justify-center rounded-full bg-theme-card-04-hex text-theme-text-sec"
            >
              <svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor">
                <path d="M208.49,120.49a12,12,0,0,1-17,0L140,69V216a12,12,0,0,1-24,0V69L64.49,120.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0l72,72A12,12,0,0,1,208.49,120.49Z" />
              </svg>
            </button>
          </div>
          <div className="type-product-base mt-1 w-full bg-transparent px-0 py-1 text-theme-text-sec outline-none placeholder:text-theme-text-ter/40">
            Add a follow up...
          </div>
        </div>
      </div>
    </div>
  );
}

export { Dashboard };
