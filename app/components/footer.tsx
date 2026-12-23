import { contact } from "@/content/profile";

const links = [
  { name: "GitHub", href: contact.github },
  { name: "LinkedIn", href: contact.linkedin },
  { name: "X", href: contact.x },
];

export default function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-5 py-8 text-sm text-muted-foreground sm:px-8 lg:px-12">
        <p>© {new Date().getFullYear()} Surendra Varikallu</p>
        <ul className="flex gap-7">
          {links.map((link) => (
            <li key={link.name}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
