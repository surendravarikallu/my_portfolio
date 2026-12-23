import type { Metadata } from "next";
import { Download } from "lucide-react";
import { BackLink } from "../components/back-link";
import Footer from "../components/footer";
import Navbar from "../components/navbar";

export const metadata: Metadata = {
  title: "Resume | Surendra Varikallu",
  description: "View or download the resume of Surendra Varikallu, full-stack and backend software engineer.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto max-w-5xl px-5 pb-20 pt-24 sm:px-8 lg:pt-28">
        <BackLink href="/">Back to home</BackLink>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
          <h1 className="section-title">Resume</h1>
          <a href="/resume.pdf?v=2026-12" download="Surendra-Varikallu-Resume.pdf" className="button-primary">
            Download PDF
            <Download className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
        <object
          data="/resume.pdf?v=2026-12#view=FitH"
          type="application/pdf"
          aria-label="Resume of Surendra Varikallu"
          className="mt-10 hidden h-[85vh] w-full rounded-xl border border-border bg-card md:block"
        >
          <p className="p-8 text-muted-foreground">This browser cannot show PDFs. Use the download button above.</p>
        </object>
        <p className="mt-8 text-pretty text-muted-foreground md:hidden">
          <a href="/resume.pdf?v=2026-12" className="inline-link text-foreground">
            Open the PDF
          </a>{" "}
          to read it on this device.
        </p>
      </main>
      <Footer />
    </>
  );
}
