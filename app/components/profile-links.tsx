import { Github, Linkedin } from "lucide-react";
import { contact } from "@/content/profile";

const profiles = [
  { name: "GitHub", href: contact.github, Icon: Github },
  { name: "LinkedIn", href: contact.linkedin, Icon: Linkedin },
];

/** Links to the profiles recruiters look for. They open in a new tab, so the site stays open. */
export default function ProfileLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center gap-x-6 ${className}`}>
      {profiles.map(({ name, href, Icon }) => (
        <li key={name}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
            {name}
          </a>
        </li>
      ))}
    </ul>
  );
}
