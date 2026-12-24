"use client";

import { type ComponentProps, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for the case study to render. Timers, because the browser draws no frames during a transition. */
async function arrival(href: string) {
  for (let i = 0; i < 100 && !document.querySelector(`[data-case="${href}"]`); i++) await wait(15);
  const cover = [...document.querySelectorAll<HTMLImageElement>("[data-case-cover] img")].find((img) => img.offsetWidth);
  if (cover) await Promise.race([cover.decode().catch(() => {}), wait(350)]);
  // Artwork draws itself just after the page appears.
  else await wait(40);
}

type Props = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & { href: string };

/**
 * A link whose project image grows into the cover of the case study.
 * Browsers without view transitions, and people who prefer less motion, just get the page.
 */
export function ProjectLink({ href, ...props }: Props) {
  const router = useRouter();

  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const image = event.currentTarget.closest("li")?.querySelector<HTMLElement>("[data-project-image]");
    if (!image) return;
    event.preventDefault();
    image.style.viewTransitionName = "project";
    const transition = document.startViewTransition(async () => {
      router.push(href);
      await arrival(href);
    });
    transition.ready.catch(() => {});
    transition.finished.catch(() => {}).finally(() => (image.style.viewTransitionName = ""));
  };

  return <Link href={href} onClick={open} {...props} />;
}
