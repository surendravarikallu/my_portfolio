"use client";

import { type FormEvent, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { Headline } from "@/components/motion";
import { contact } from "@/content/profile";
import ProfileLinks from "./profile-links";

const field =
  "mt-2 w-full rounded-lg border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-foreground/40 focus:border-foreground/60";

export default function ContactSection() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // People never see this field, so only a program fills it in.
    if (data.get("website")) return setStatus("error");
    setStatus("sending");
    try {
      const emailjs = (await import("@emailjs/browser")).default;
      await emailjs.send(
        "service_41or11c",
        "template_2psgheo",
        { from_name: data.get("name"), email: data.get("email"), message: data.get("message") },
        { publicKey: "f29AK1znO_Oxxaruo", blockHeadless: true, limitRate: { id: "contact", throttle: 10000 } }
      );
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" data-world="contact" aria-labelledby="contact-title" className="section min-h-[100svh] !pb-[30svh]">
      <Headline
        id="contact-title"
        className="contact-title"
      >
        {"Hiring? Let’s\u00a0talk."}
      </Headline>
      <div className="mt-8 grid gap-x-20 gap-y-14 lg:mt-14 lg:grid-cols-2">
        <div>
          <p className="max-w-[32rem] text-pretty text-lg leading-relaxed text-muted-foreground">
            Send me a message about a role or an interview, or reach me directly by email or phone.
          </p>
          <p className="mt-6 break-words font-display text-xl font-semibold tracking-tight sm:text-2xl">
            <a href={`mailto:${contact.email}`} className="inline-link inline-block py-2.5">
              {contact.email}
            </a>
          </p>
          <p className="mt-2 text-muted-foreground">
            <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="inline-flex h-11 items-center hover:text-foreground lg:inline lg:h-auto">
              {contact.phone}
            </a>
            <br />
            {contact.location}
          </p>
          <ProfileLinks className="mt-4" />
        </div>

        <form onSubmit={onSubmit} onInput={() => status !== "sending" && setStatus("idle")} aria-busy={status === "sending"} className="space-y-6">
          <label className="block text-sm font-medium">
            Name
            <input name="name" type="text" required maxLength={100} autoComplete="name" className={`${field} h-12`} />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" className={`${field} h-12`} />
          </label>
          <label className="block text-sm font-medium">
            Message
            <textarea name="message" required maxLength={5000} rows={6} className={`${field} resize-y py-3 leading-relaxed`} />
          </label>
          <div aria-hidden="true" className="sr-only">
            <label>
              Leave this empty
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <button type="submit" disabled={status === "sending"} className="button-primary min-w-[10rem] justify-center disabled:opacity-60">
            {status === "sending" && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {status === "sending" ? "Sending" : "Send message"}
          </button>
          <p role="status" className="min-h-6 text-sm">
            {status === "sent" && (
              <span className="reply inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-signal" aria-hidden="true" />
                Message sent. I will reply by email.
              </span>
            )}
            {status === "error" && (
              <span className="reply inline-block text-destructive">
                The message did not send. Please email me at {contact.email} instead.
              </span>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
