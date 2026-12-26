import AboutSection from "./components/about-section";
import ContactSection from "./components/contact-section";
import CredentialsSection from "./components/credentials-section";
import ExperienceSection from "./components/experience-section";
import Footer from "./components/footer";
import HeroSection from "./components/hero-section";
import Navbar from "./components/navbar";
import SkillsSection from "./components/skills-section";
import WorkSection from "./components/work-section";

export default function Portfolio() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="relative">
        <HeroSection />
        <div className="relative">
          <WorkSection />
          <SkillsSection />
          <ExperienceSection />
          <CredentialsSection />
          <AboutSection />
          <ContactSection />
        </div>
      </main>
      <Footer />
    </>
  );
}
