import AboutSection from "./components/about-section";
import ContactSection from "./components/contact-section";
import CredentialsSection from "./components/credentials-section";
import ExperienceSection from "./components/experience-section";
import Footer from "./components/footer";
import HeroSection from "./components/hero-section";
import Navbar from "./components/navbar";
import { WorldCanvas } from "@/components/3d/world/WorldCanvas";
import WorkSection from "./components/work-section";

export default function Portfolio() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="relative">
        <WorldCanvas />
        <HeroSection />
        <div className="relative">
          <WorkSection />
          <AboutSection />
          <ExperienceSection />
          <CredentialsSection />
          <ContactSection />
        </div>
      </main>
      <Footer />
    </>
  );
}
