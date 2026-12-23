"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { name: "About", href: "/#about" },
  { name: "Experience", href: "/#experience" },
  { name: "Work", href: "/#work" },
  { name: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open ? "border-border bg-background" : "border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <a href="/#home" aria-label="SV, Surendra Varikallu, home" className="font-display text-xl font-semibold tracking-tight">
          SV
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a key={link.name} href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              {link.name}
            </a>
          ))}
          <a
            href="/resume"
            className="inline-flex h-9 items-center rounded-full border border-foreground/25 px-4 text-sm font-medium transition-colors hover:border-foreground"
          >
            Resume
          </a>
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="-mr-2.5 flex h-11 w-11 items-center justify-center md:hidden"
        >
          {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-border px-5 pb-6 pt-2 sm:px-8 md:hidden">
          {[...links, { name: "Resume", href: "/resume" }].map((link) => (
            <a
              key={link.name}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block py-3 font-display text-2xl font-medium tracking-tight"
            >
              {link.name}
            </a>
          ))}
        </nav>
      )}
      <span aria-hidden="true" className="scroll-progress absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-signal" />
    </header>
  );
}
