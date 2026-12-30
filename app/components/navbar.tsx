"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { FileText, LayoutGrid, Mail, Menu, X } from "lucide-react";
import { SoundButton } from "@/components/sound-button";
import { contact } from "@/content/profile";

const links = [
  { name: "Work", href: "/#work" },
  { name: "Skills", href: "/#skills" },
  { name: "Experience", href: "/#experience" },
  { name: "About", href: "/#about" },
  { name: "Contact", href: "/#contact" },
];

/** Sections in page order, and the menu entry each belongs to. */
const sections = [
  ["work", "Work"],
  ["skills", "Skills"],
  ["experience", "Experience"],
  ["certificates", "Experience"],
  ["about", "About"],
  ["contact", "Contact"],
];

const barLinks = [
  { name: "Work", href: "/#work", Icon: LayoutGrid },
  { name: "Resume", href: "/resume", Icon: FileText },
  { name: "Contact", href: "/#contact", Icon: Mail },
];

const iconButton = "-mr-2.5 flex h-11 w-11 items-center justify-center";

export default function Navbar() {
  const menu = useRef<HTMLDialogElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const nav = useRef<HTMLElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const onResume = usePathname() === "/resume";
  const [scrolled, setScrolled] = useState(false);
  const [bar, setBar] = useState(false);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    // Browsers without scroll-driven animations get the progress line from here.
    const drawLine = !CSS.supports("animation-timeline: scroll()");
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      // The bar stays away from the hero's own buttons, the contact form and the footer.
      const screen = window.innerHeight;
      const form = document.getElementById("contact")?.getBoundingClientRect().top ?? Infinity;
      const left = document.documentElement.scrollHeight - window.scrollY - screen;
      if (drawLine && progress.current) {
        progress.current.style.transform = `scaleX(${window.scrollY / Math.max(window.scrollY + left, 1)})`;
      }
      setBar(window.scrollY > screen * 0.5 && form > screen * 0.6 && left > 160);
      const passed = sections.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < screen * 0.4);
      setCurrent(passed.at(-1)?.[1] ?? "");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // One line slides from link to link. It grows in place the first time, so it never flies in from the edge.
  useEffect(() => {
    const line = mark.current;
    if (!line) return;
    const place = () => {
      const link = nav.current?.querySelector<HTMLElement>('[aria-current="location"]');
      if (!link || !link.offsetWidth) return void delete line.dataset.on;
      const fresh = line.dataset.on === undefined;
      line.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
      if (fresh) {
        line.style.transition = "none";
        line.getBoundingClientRect();
        line.style.transition = "";
      }
      line.dataset.on = "";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [current]);

  // The menu button is gone on wide screens, so an open menu must not stay behind.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const close = () => menu.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  const close = () => menu.current?.close();

  return (
    <>
      <header
        className={`site-header fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
          scrolled ? "border-border bg-background" : "border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <a href="/#home" aria-label="SV, Surendra Varikallu, home" className="inline-flex h-11 items-center font-display text-xl font-semibold tracking-tight">
            SV
          </a>

          <nav ref={nav} aria-label="Main" className="relative ml-auto hidden items-center gap-6 md:flex lg:gap-8">
            {links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                aria-current={link.name === current ? "location" : undefined}
                className="py-3 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current]:text-foreground"
              >
                {link.name}
              </a>
            ))}
            <a
              href="/resume"
              aria-current={onResume ? "page" : undefined}
              className="inline-flex h-11 items-center rounded-full border border-foreground/25 px-5 text-sm font-medium transition-colors hover:border-foreground aria-[current]:border-signal lg:h-9 lg:px-4"
            >
              Resume
            </a>
            <span ref={mark} aria-hidden="true" className="nav-mark" />
          </nav>

          <div className="flex items-center gap-1 md:ml-2">
          <SoundButton />
          <button
            type="button"
            onClick={() => menu.current?.showModal()}
            aria-label="Open menu"
            aria-haspopup="dialog"
            className={`${iconButton} md:hidden`}
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          </div>
        </div>
        <span ref={progress} aria-hidden="true" className="scroll-progress absolute inset-x-0 -bottom-px h-0.5 origin-left scale-x-0 bg-signal" />
      </header>

      <dialog
        ref={menu}
        aria-label="Menu"
        className="menu m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-background text-foreground"
      >
        <div className="flex min-h-full flex-col px-5 pb-8 sm:px-8">
          <div className="flex h-16 shrink-0 items-center justify-between">
            <span aria-hidden="true" className="font-display text-xl font-semibold tracking-tight">
              SV
            </span>
            <button type="button" onClick={close} aria-label="Close menu" className={iconButton}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Menu" className="my-auto py-6">
            {[...links, { name: "Resume", href: "/resume" }].map((link, i) => (
              <a
                key={link.name}
                href={link.href}
                onClick={close}
                aria-current={link.name === current ? "location" : undefined}
                style={{ "--i": i } as CSSProperties}
                className="block py-1.5 font-display text-[clamp(2.5rem,13vw,4rem)] font-semibold leading-tight tracking-[-0.035em] active:text-signal aria-[current]:text-signal"
              >
                {link.name}
              </a>
            ))}
          </nav>
          <div className="border-t border-border pt-4 text-muted-foreground">
            <a href={`mailto:${contact.email}`} className="flex h-11 items-center text-foreground">
              {contact.email}
            </a>
            <p className="flex gap-7">
              <a href={contact.github} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center">
                GitHub
              </a>
              <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center">
                LinkedIn
              </a>
            </p>
          </div>
        </div>
      </dialog>

      <nav
        aria-label="Quick links"
        inert={!bar}
        className={`fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm rounded-full border border-foreground/15 bg-card p-1.5 transition-[transform,opacity] duration-300 ease-out md:hidden ${
          bar ? "" : "translate-y-24 opacity-0"
        }`}
      >
        {barLinks.map(({ name, href, Icon }) => (
          <a
            key={name}
            href={href}
            className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition-transform active:scale-[0.97] ${
              name === "Contact" ? "bg-foreground text-background" : ""
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {name}
          </a>
        ))}
      </nav>
    </>
  );
}
