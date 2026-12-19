import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-navy text-white hover:bg-navy-2",
  accent: "bg-accent text-ink hover:brightness-105",
  outline: "border border-ink-3 bg-white text-ink hover:border-ink hover:bg-page",
  outlineLight: "border border-white/40 text-white hover:bg-white hover:text-navy",
  whatsapp: "bg-ok-fg text-white hover:brightness-110",
} as const;

type Props = {
  variant?: keyof typeof variants;
  size?: "md" | "lg";
  className?: string;
  children: React.ReactNode;
};

const base =
  "btn-lift inline-flex items-center justify-center gap-2 rounded-md font-semibold active:translate-y-px active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none aria-busy:pointer-events-none aria-busy:opacity-80";

function classes({ variant = "primary", size = "md", className }: Props) {
  return cn(base, variants[variant], size === "lg" ? "h-12 px-6 text-base" : "h-10 px-4 text-sm", className);
}

/** loading: shows a spinner and blocks repeat clicks while a real operation is running. */
export function Button({ variant, size, className, children, loading, ...rest }: Props & { loading?: boolean } & React.ComponentProps<"button">) {
  return (
    <button className={classes({ variant, size, className, children })} aria-busy={loading || undefined} disabled={rest.disabled || loading} {...rest}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}

export function ButtonLink({
  variant, size, className, children, external, ...rest
}: Props & { href: string; external?: boolean } & Omit<React.ComponentProps<"a">, "href">) {
  const cls = classes({ variant, size, className, children });
  if (external) {
    return <a className={cls} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  }
  return <Link className={cls} {...rest}>{children}</Link>;
}
