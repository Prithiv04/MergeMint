import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { DemoStoreProvider } from "@/hooks/use-demo-store";
import { MotionRoot } from "@/components/shared/MotionPrimitives";
import "./globals.css";

export const metadata: Metadata = {
  title: "MergeMint — Fund the issue. Verify the merge. Release the reward.",
  description:
    "GitHub-native bounty funding and deterministic merge verification powered by Nervos Fiber hold invoices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen font-sans antialiased">
        <MotionRoot>
          <DemoStoreProvider>{children}</DemoStoreProvider>
        </MotionRoot>
      </body>
    </html>
  );
}
