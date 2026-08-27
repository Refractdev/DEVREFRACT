import type { SVGProps } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Box,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CreditCard,
  GitPullRequest,
  Inbox,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  WifiOff,
  X,
} from "lucide-react";

export type IconName =
  | "overview"
  | "repo"
  | "pull-request"
  | "insights"
  | "settings"
  | "github"
  | "arrow-up-right"
  | "arrow-right"
  | "dot"
  | "check"
  | "alert"
  | "chevron"
  | "chevron-down"
  | "shield"
  | "sparkles"
  | "bell"
  | "card"
  | "users"
  | "wifi-off"
  | "search"
  | "logout"
  | "close";

const ICONS: Record<Exclude<IconName, "github">, LucideIcon> = {
  overview: Inbox,
  repo: Box,
  "pull-request": GitPullRequest,
  insights: ChartNoAxesColumn,
  settings: Settings,
  "arrow-up-right": ArrowUpRight,
  "arrow-right": ArrowRight,
  dot: Circle,
  check: Check,
  alert: AlertTriangle,
  chevron: ChevronRight,
  "chevron-down": ChevronDown,
  shield: ShieldCheck,
  sparkles: Sparkles,
  bell: Bell,
  card: CreditCard,
  users: Users,
  "wifi-off": WifiOff,
  search: Search,
  logout: LogOut,
  close: X,
};

type Props = {
  name: IconName;
  size?: number;
} & Omit<LucideProps, "name" | "ref" | "size">;

/** Lucide pack + GitHub brand mark (Lucide dropped brand icons). */
export function Icon({ name, size = 16, className, ...rest }: Props) {
  const cls = ["icon", className].filter(Boolean).join(" ");

  if (name === "github") {
    const svgProps = rest as SVGProps<SVGSVGElement>;
    return (
      <svg
        className={cls}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        {...svgProps}
      >
        <path d="M12 2C6.477 2 2 6.584 2 12.253c0 4.53 2.865 8.37 6.839 9.724.5.094.682-.222.682-.482 0-.237-.009-.866-.013-1.7-2.782.62-3.369-1.38-3.369-1.38-.454-1.183-1.11-1.498-1.11-1.498-.908-.636.069-.623.069-.623 1.004.072 1.532 1.06 1.532 1.06.892 1.57 2.341 1.116 2.91.854.091-.666.35-1.117.636-1.373-2.22-.26-4.555-1.143-4.555-5.087 0-1.123.39-2.043 1.029-2.764-.103-.26-.446-1.302.098-2.714 0 0 .84-.276 2.75 1.055A9.28 9.28 0 0 1 12 6.915a9.28 9.28 0 0 1 2.504.347c1.909-1.331 2.748-1.055 2.748-1.055.546 1.412.203 2.454.1 2.714.64.721 1.028 1.641 1.028 2.764 0 3.953-2.338 4.823-4.566 5.079.359.317.679.943.679 1.901 0 1.373-.012 2.48-.012 2.817 0 .263.18.582.688.482A10.02 10.02 0 0 0 22 12.253C22 6.584 17.523 2 12 2Z" />
      </svg>
    );
  }

  const Lucide = ICONS[name];
  return (
    <Lucide
      className={cls}
      size={size}
      strokeWidth={2}
      absoluteStrokeWidth={false}
      aria-hidden="true"
      focusable="false"
      {...rest}
    />
  );
}
