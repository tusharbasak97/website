import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/sections/hero";
import { AboutSection } from "@/components/sections/about";
import { CertificatesSection } from "@/components/sections/certificates";
import { ProjectsSection } from "@/components/sections/projects";
import { TerminalSection } from "@/components/sections/terminal";
import { ContactSection } from "@/components/sections/contact";
import { Footer } from "@/components/footer";
import { ScrollToTop } from "@/components/scroll-to-top";
import { TabletFloatingNav } from "@/components/tablet-nav";
import { CustomCursor } from "@/components/custom-cursor";
import { StyleSwitcher } from "@/components/style-switcher";
import { OverlayControls } from "@/components/interactive/overlay-controls";

export default function Home() {
  return (
    <div className="relative w-full min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:rounded-lg focus:bg-skin focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-skin"
      >
        Skip to main content
      </a>
      <CustomCursor />
      <Navbar />
      <OverlayControls />
      <main id="main-content" className="w-full">
        <HeroSection />
        <AboutSection />
        <CertificatesSection />
        <ProjectsSection />
        <TerminalSection />
        <ContactSection />
      </main>
      <Footer />
      <ScrollToTop />
      <TabletFloatingNav />
      <StyleSwitcher />
    </div>
  );
}
