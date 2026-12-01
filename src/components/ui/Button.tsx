import Link from "next/link";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-navy text-white hover:bg-ink",
  accent: "bg-accent text-ink hover:brightness-95",
  outline: "border border-ink-3 bg-white text-ink hover:border-ink",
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
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none";

function classes({ variant = "primary", size = "md", className }: Props) {
  return cn(base, variants[variant], size === "lg" ? "h-12 px-6 text-base" : "h-10 px-4 text-sm", className);
}

export function Button({ variant, size, className, children, ...rest }: Props & React.ComponentProps<"button">) {
  return <button className={classes({ variant, size, className, children })} {...rest}>{children}</button>;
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
