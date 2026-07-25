import * as React from 'react';

import { cn } from '@/lib/utils';

export interface MediaContainerProps {
  children: React.ReactNode;
  className?: string;
  bgLight?: string;
  bgDark?: string;
}

function MediaContainer({
  children,
  className,
  bgLight = '#D9D5CF',
  bgDark = '#4A443B',
}: MediaContainerProps) {
  return (
    <div
      className={cn('relative grid grid-cols-1 grid-rows-1 overflow-hidden', className)}
      style={{
        '--layered-media-bg-light': bgLight,
        '--layered-media-bg-dark': bgDark,
      } as React.CSSProperties}
    >
      <div className="media-light absolute inset-0 z-0" style={{ backgroundColor: bgLight }} />
      <div className="media-dark absolute inset-0 z-0" style={{ backgroundColor: bgDark }} />
      <div className="relative z-20 col-span-full row-span-full h-full min-h-0">
        {children}
      </div>
    </div>
  );
}

export { MediaContainer };
