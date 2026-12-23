import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex h-11 items-center gap-2 rounded-full border border-foreground/25 pl-4 pr-5 text-sm font-medium transition-colors hover:border-foreground"
    >
      <ArrowLeft className="h-4 w-4 transition-transform duration-300 ease-out group-hover:-translate-x-1" aria-hidden="true" />
      {children}
    </Link>
  );
}
