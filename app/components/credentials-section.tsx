import { ArrowUpRight, Plus } from "lucide-react";
import { Headline } from "@/components/motion";
import { type Credential, mainCredentials, otherCredentials } from "@/content/credentials";

function Row({ credential, small = false }: { credential: Credential; small?: boolean }) {
  const { href } = credential;
  const layout = `grid gap-x-10 gap-y-1 sm:grid-cols-[1fr_auto] sm:items-baseline ${small ? "py-4" : "py-6"}`;
  const words = (
    <>
        <span className={small ? "font-medium" : "font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl lg:text-3xl"}>
          {credential.title}
        </span>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          {credential.issuer}, {credential.year}
          {href && (
            <>
          <span className="sr-only">, view on {credential.source}</span>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal" aria-hidden="true" />
            </>
          )}
        </span>
    </>
  );

  return (
    <li className="rise border-b border-border">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={`group transition-colors hover:text-signal ${layout}`}>
          {words}
        </a>
      ) : (
        <div className={layout}>{words}</div>
      )}
    </li>
  );
}

export default function CredentialsSection() {
  return (
    <section id="certificates" data-veil data-world="credentials" aria-labelledby="credentials-title" className="section">
      <Headline id="credentials-title">Certifications</Headline>
      <ul className="mt-12 border-t border-border">
        {mainCredentials.map((credential) => (
          <Row key={credential.title} credential={credential} />
        ))}
      </ul>
      <details className="more group/more mt-6">
        <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
          <Plus className="h-4 w-4 transition-transform duration-200 group-open/more:rotate-45" aria-hidden="true" />
          {otherCredentials.length} more courses and certificates
        </summary>
        <ul className="mt-4 border-t border-border">
          {otherCredentials.map((credential) => (
            <Row key={credential.title} credential={credential} small />
          ))}
        </ul>
      </details>
    </section>
  );
}
