"use client";

import { type FormEvent, useState } from "react";
import { ParticleMark } from "@/components/particle-mark";
import { contact } from "@/content/profile";

const field =
  "mt-2 w-full rounded-lg border border-input bg-card px-4 text-base text-foreground placeholder:text-muted-foreground/70 transition-colors hover:border-foreground/40";

export default function ContactSection() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    try {
      const emailjs = (await import("@emailjs/browser")).default;
      await emailjs.send(
        "service_41or11c",
        "template_2psgheo",
        { from_name: data.get("name"), email: data.get("email"), message: data.get("message") },
        "f29AK1znO_Oxxaruo"
      );
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="section">
      <div className="grid gap-x-20 gap-y-14 lg:grid-cols-2">
        <div>
          <h2 id="contact-title" className="section-title">
            Hiring, or curious how something works?
          </h2>
          <p className="mt-6 max-w-[32rem] text-pretty text-lg leading-relaxed text-muted-foreground">
            Write to me about a role, or ask for a walkthrough of the private code behind these projects.
          </p>
          <p className="mt-8 break-words font-display text-xl font-semibold tracking-tight sm:text-2xl">
            <a href={`mailto:${contact.email}`} className="inline-link">
              {contact.email}
            </a>
          </p>
          <p className="mt-4 text-muted-foreground">
            <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-foreground">
              {contact.phone}
            </a>
            <br />
            {contact.location}
          </p>
          <ParticleMark className="mt-10 hidden h-64 w-full max-w-md lg:block" />
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <label className="block text-sm font-medium">
            Name
            <input name="name" type="text" required autoComplete="name" className={`${field} h-12`} />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" className={`${field} h-12`} />
          </label>
          <label className="block text-sm font-medium">
            Message
            <textarea name="message" required rows={6} className={`${field} resize-y py-3 leading-relaxed`} />
          </label>
          <button type="submit" disabled={status === "sending"} className="button-primary disabled:opacity-60">
            {status === "sending" ? "Sending" : "Send message"}
          </button>
          <p role="status" className="min-h-6 text-sm">
            {status === "sent" && "Message sent. I will reply by email."}
            {status === "error" && (
              <span className="text-destructive">
                The message did not send. Please email me at {contact.email} instead.
              </span>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
