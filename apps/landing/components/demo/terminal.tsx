import { cn } from '@/lib/utils';

export interface TerminalProps {
  className?: string;
}

const lines = [
  { text: '$ devrefract review ./src --pr=42', type: 'input' },
  { text: 'Analyzing pull request #42...', type: 'output' },
  { text: '✓ Checking for structural patterns...', type: 'success' },
  { text: '✓ Fetch-in-Component: 2 instances', type: 'success' },
  { text: '✓ Mutating Props: 1 instance', type: 'warning' },
  { text: '', type: 'output' },
  { text: 'Corrections ready for 1 pattern.', type: 'output' },
  { text: 'Accept on GitHub to apply fixes.', type: 'output' },
  { text: '', type: 'output' },
  { text: '$ _', type: 'cursor' },
];

function Terminal({ className }: TerminalProps) {
  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-auto bg-[#0d0d0a] p-4 font-["var(--font-mono)"]',
        className,
      )}
    >
      {lines.map((line, i) => {
        if (line.type === 'input') {
          return (
            <div key={i} className="flex text-[13px]">
              <span className="mr-2 text-theme-text-sec">$</span>
              <span className="text-theme-text">{line.text.slice(2)}</span>
            </div>
          );
        }
        if (line.type === 'success') {
          return (
            <div key={i} className="text-[13px] text-theme-product-ansi-green">
              {line.text}
            </div>
          );
        }
        if (line.type === 'warning') {
          return (
            <div key={i} className="text-[13px] text-[#f5a524]">
              {line.text}
            </div>
          );
        }
        if (line.type === 'cursor') {
          return (
            <div key={i} className="flex text-[13px]">
              <span className="mr-2 text-theme-text-sec">$</span>
              <span className="animate-pulse text-theme-text">_</span>
            </div>
          );
        }
        return (
          <div key={i} className="text-[13px] text-theme-text">
            {line.text || '\u00A0'}
          </div>
        );
      })}
    </div>
  );
}

export { Terminal };
