import Navbar from "@/components/Navbar";
import Hero from "@/components/sections/Hero";
import Affordability from "@/components/sections/Affordability";
import AppShowcase from "@/components/sections/AppShowcase";
import HowItWorks from "@/components/sections/HowItWorks";
import WhyWeShare from "@/components/sections/WhyWeShare";
import OurStory from "@/components/sections/OurStory";
import Download from "@/components/sections/Download";
import Contact from "@/components/sections/Contact";
import SiteFooter from "@/components/sections/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Affordability />
        <AppShowcase />
        <HowItWorks />
        <WhyWeShare />
        <OurStory />
        <Download />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
