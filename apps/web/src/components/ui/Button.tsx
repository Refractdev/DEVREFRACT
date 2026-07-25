import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

type Variant = "default" | "primary" | "ghost";

function variantClass(variant: Variant): string {
  if (variant === "primary") return "btn btn-primary";
  if (variant === "ghost") return "btn btn-ghost";
  return "btn";
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
};

export function Button({
  variant = "default",
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const classes = [variantClass(variant), className].filter(Boolean).join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

type ButtonLinkProps = LinkProps & {
  variant?: Variant;
  children: ReactNode;
};

export function ButtonLink({
  variant = "default",
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  const classes = [variantClass(variant), className].filter(Boolean).join(" ");
  return (
    <Link className={classes} {...rest}>
      {children}
    </Link>
  );
}
