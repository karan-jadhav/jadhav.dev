import { site } from "@/lib/site";

const personJsonLd = {
  "@type": "Person",
  "@id": `${site.url}/#person`,
  name: site.name,
  url: site.url,
  email: `mailto:${site.email}`,
  jobTitle: "Senior Software Engineer",
  worksFor: { "@type": "Organization", name: "Morningstar" },
  homeLocation: { "@type": "Place", name: site.location },
  sameAs: [site.github, site.linkedin, "https://x.com/IamKaranJadhav"],
  knowsAbout: [
    "Backend engineering",
    "Python",
    "PostgreSQL",
    "Distributed systems",
    "Geospatial data",
    "Vector search",
  ],
};

export const websiteJsonLd = {
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  url: site.url,
  name: site.name,
  alternateName: "jadhav.dev",
  description: site.description,
  inLanguage: "en",
  publisher: { "@id": personJsonLd["@id"] },
};

export function profilePageJsonLd(path: string, description: string) {
  return {
    "@type": "ProfilePage",
    "@id": `${site.url}${path}#profile`,
    url: path === "/" ? site.url : `${site.url}${path}`,
    name: site.name,
    description,
    inLanguage: "en",
    isPartOf: { "@id": websiteJsonLd["@id"] },
    mainEntity: personJsonLd,
  };
}
