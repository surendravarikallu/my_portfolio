import { ViewSwitch } from "@/components/view-switch";
import { contact } from "@/content/profile";

const links = [
  { name: "GitHub", href: contact.github },
  { name: "LinkedIn", href: contact.linkedin },
  { name: "LeetCode", href: contact.leetcode },
  { name: "X", href: contact.x },
];

export default function Footer() {
  return (
    <footer data-footer className="relative border-t border-border bg-background">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-10 gap-y-2 px-5 py-6 text-sm text-muted-foreground sm:px-8 lg:px-12">
        <p>© {new Date().getFullYear()} Surendra Varikallu</p>
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {links.map((link) => (
            <li key={link.name}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center transition-colors hover:text-foreground">
                {link.name}
              </a>
            </li>
          ))}
          <li>
            <ViewSwitch className="inline-flex h-11 items-center transition-colors hover:text-foreground" />
          </li>
        </ul>
      </div>
    </footer>
  );
}
