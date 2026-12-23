import type { Metadata } from "next";
import { Download } from "lucide-react";
import Footer from "../components/footer";
import Navbar from "../components/navbar";

export const metadata: Metadata = {
  title: "Resume | Surendra Varikallu",
  description: "View or download the resume of Surendra Varikallu, full-stack and AI developer.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto max-w-5xl px-5 pb-20 pt-32 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <h1 className="section-title">Resume</h1>
          <a href="/resume.pdf" download="Surendra-Varikallu-Resume.pdf" className="button-primary">
            Download PDF
            <Download className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
        <object
          data="/resume.pdf#view=FitH"
          type="application/pdf"
          aria-label="Resume of Surendra Varikallu"
          className="mt-10 hidden h-[85vh] w-full rounded-xl border border-border bg-card md:block"
        >
          <p className="p-8 text-muted-foreground">This browser cannot show PDFs. Use the download button above.</p>
        </object>
        <p className="mt-8 text-pretty text-muted-foreground md:hidden">
          <a href="/resume.pdf" className="inline-link text-foreground">
            Open the PDF
          </a>{" "}
          to read it on this device.
        </p>
      </main>
      <Footer />
    </>
  );
}
