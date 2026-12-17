import React from "react";
import { Navbar } from "@/components/marketing/Navbar";
import { HeroSection } from "@/components/marketing/HeroSection";
import { BrandTicker } from "@/components/marketing/BrandTicker";
import { ProblemSection } from "@/components/marketing/ProblemSection";
import { HowItWorksSection } from "@/components/marketing/HowItWorksSection";
import { InteractiveDemoSection } from "@/components/marketing/InteractiveDemoSection";
import { FeaturesSection } from "@/components/marketing/FeaturesSection";
import { VerificationShowcase } from "@/components/marketing/VerificationShowcase";
import { ArchitectureSection } from "@/components/marketing/ArchitectureSection";
import { ReceiptShowcaseSection } from "@/components/marketing/ReceiptShowcaseSection";
import { AudienceAndFiberSection } from "@/components/marketing/AudienceAndFiberSection";
import { TrustFaqCtaFooter } from "@/components/marketing/TrustFaqCtaFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#090B10] text-[#F5F6FA] selection:bg-[#6385FF]/30 selection:text-[#F5F6FA]">
      <Navbar />
      <main>
        <HeroSection />
        <BrandTicker />
        <ProblemSection />
        <HowItWorksSection />
        <InteractiveDemoSection />
        <FeaturesSection />
        <VerificationShowcase />
        <ArchitectureSection />
        <ReceiptShowcaseSection />
        <AudienceAndFiberSection />
        <TrustFaqCtaFooter />
      </main>
    </div>
  );
}
