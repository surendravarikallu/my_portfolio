import type { Metadata } from "next";
import Link from "next/link";
import Footer from "./components/footer";
import Navbar from "./components/navbar";

export const metadata: Metadata = {
  title: "Page not found | Surendra Varikallu",
  description: "This page does not exist.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="mx-auto flex min-h-[80svh] max-w-[1400px] flex-col justify-center px-5 pb-20 pt-24 sm:px-8 lg:px-12">
        <h1 className="section-title">Page not found</h1>
        <p className="mt-5 max-w-[32rem] text-pretty text-lg leading-relaxed text-muted-foreground">
          The address may be mistyped, or the page may have moved.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2">
          <Link href="/" className="button-primary">
            Go to the home page
          </Link>
          <Link href="/#work" className="text-link">
            See my work
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
