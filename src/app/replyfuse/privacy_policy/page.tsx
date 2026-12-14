import CurrentYear from "@/components/CurrentYear";
import type { Metadata } from "next";

export const dynamic = "force-static";

const description =
  "How ReplyFuse collects, uses, and deletes tester data during its prototype phase.";

export const metadata: Metadata = {
  title: {
    absolute: "ReplyFuse privacy policy",
  },
  description,
  alternates: {
    canonical: "/replyfuse/privacy_policy",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/replyfuse/privacy_policy",
    siteName: "ReplyFuse",
    title: "ReplyFuse privacy policy",
    description,
  },
  twitter: {
    card: "summary",
    title: "ReplyFuse privacy policy",
    description,
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
      <main id="main" className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-serif text-5xl md:text-6xl text-center mb-10">
          Privacy policy
        </h1>
        <section className="space-y-10">
          {/* Introduction */}
          <div>
            <h2 className="text-xl md:text-2xl font-medium text-white">
              Introduction
            </h2>
            <p className="mt-3 text-[#dcd6e1]">
              This policy covers the ReplyFuse prototype testing phase. We are
              committed to protecting your personal information during testing.
            </p>
          </div>

          {/* Data Collection */}
          <div>
            <h2 className="text-xl md:text-2xl font-medium text-white">
              Data collection
            </h2>
            <p className="mt-3 text-[#dcd6e1]">
              We may collect limited information from users explicitly assigned
              as testers. We use this data only to test and improve ReplyFuse.
            </p>
            <p className="mt-3 text-[#dcd6e1]">
              We do not collect personal data from anyone outside the designated
              testing group.
            </p>
          </div>

          {/* Data Usage */}
          <div>
            <h2 className="text-xl md:text-2xl font-medium text-white">
              Data use
            </h2>
            <p className="mt-3 text-[#dcd6e1]">
              We use collected data only to improve and debug the application.
              We will not share it with third parties.
            </p>
          </div>

          {/* Data Retention */}
          <div>
            <h2 className="text-xl md:text-2xl font-medium text-white">
              Data retention
            </h2>
            <p className="mt-3 text-[#dcd6e1]">
              We will store all testing data securely and delete it after the
              prototype phase or when a tester requests deletion.
            </p>
          </div>

          {/* Contact Us */}
          <div>
            <h2 className="text-xl md:text-2xl font-medium text-white">
              Contact
            </h2>
            <p className="mt-3 text-[#dcd6e1]">
              For questions or concerns about this policy, email us.
            </p>
            <p className="mt-2 text-[#dcd6e1]">
              Email:{" "}
              <a
                href="mailto:contact@replyfuse.com"
                className="text-[var(--gold)] hover:text-white underline underline-offset-2"
              >
                contact@replyfuse.com
              </a>
            </p>
          </div>
        </section>

        <footer className="text-center text-[var(--muted)] text-sm mt-12">
          © <CurrentYear /> ReplyFuse. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
