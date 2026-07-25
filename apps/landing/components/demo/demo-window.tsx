import * as React from 'react';

import { cn } from '@/lib/utils';

export interface DemoWindowProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  width?: number;
  height?: number;
  minWidth?: number;
  minHeight?: number;
}

function DemoWindow({
  title = 'DevRefract Desktop',
  children,
  className,
  style,
  width = 680,
  height = 475,
  minWidth = 420,
  minHeight = 260,
}: DemoWindowProps) {
  const halfW = Math.round(width / 2);
  const halfH = Math.round(height / 2);

  return (
    <div
      className={cn(
        'group absolute rounded-[10px] overflow-hidden flex flex-col bg-theme-product-chrome select-none',
        className,
      )}
      style={{
        left: `clamp(calc(var(--demo-pad, 32px) + ${halfW}px), 50%, calc(100% - var(--demo-pad, 32px) - ${halfW}px))`,
        top: `clamp(calc(var(--demo-pad, 32px) + ${halfH}px), 50%, calc(100% - var(--demo-pad, 32px) - ${halfH}px))`,
        width: `${width}px`,
        minWidth: `${minWidth}px`,
        height: `${height}px`,
        minHeight: `${minHeight}px`,
        maxHeight: 'calc(100% - 2 * var(--demo-pad, 32px))',
        transform: 'translate(-50%, -50%) scale(1)',
        transformOrigin: 'center center',
        zIndex: 10,
        boxShadow:
          '0 28px 70px rgba(0, 0, 0, 0.14), 0 14px 32px rgba(0, 0, 0, 0.1), 0 0 0 1px var(--color-theme-border-02)',
        ...style,
      }}
    >
      {/* Title bar */}
      <div className="border-theme-border-02 relative flex h-7 items-center justify-between border-b px-2">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02" />
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02" />
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-theme-border-02" />
        </div>
        <div className="type-product-base pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 truncate text-center opacity-70">
          {title}
        </div>
        <div className="-mr-1 flex items-center">
          <button
            type="button"
            className="transition-opacity duration-200 type-product-base rounded px-2 py-1 text-theme-text-sec hover:bg-theme-bg-hover cursor-pointer opacity-0 group-hover:opacity-100"
          >
            Get DevRefract
          </button>
        </div>
      </div>
      {/* Content */}
      <div className="min-h-0 w-full flex-1 overflow-hidden" data-demo-desktop-content="true">
        <div className="h-full min-h-0 w-full overflow-hidden relative">
          {children}
        </div>
      </div>
    </div>
  );
}

export { DemoWindow };
