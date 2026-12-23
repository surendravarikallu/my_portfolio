export function StructuredData() {
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": "https://surendravarikallu.dev/#person",
    "name": "Surendra Varikallu",
    "url": "https://surendravarikallu.dev",
    "image": "https://surendravarikallu.dev/preview.png",
    "jobTitle": "Software Engineer",
    "description": "Surendra Varikallu is a full-stack and backend software engineer and final-year computer science student in India, open to full-time software roles.",
    "alumniOf": {
      "@type": "EducationalOrganization",
      "name": "KITS Akshar Institute of Technology",
    },
    "sameAs": [
      "https://github.com/surendravarikallu",
      "https://www.linkedin.com/in/surendravarikallu/",
      "https://leetcode.com/u/surendra-varikallu",
      "https://x.com/surendravarikallu",
      "https://www.credly.com/users/surendra-varikallu",
    ],
    "knowsAbout": [
      "Full Stack Development",
      "React.js",
      "Next.js",
      "Node.js",
      "Python",
      "Django",
      "ServiceNow CSA & CAD",
      "AWS Certified AI Practitioner",
      "SAP ABAP Cloud",
      "PostgreSQL",
      "System Architecture & Scalability",
      "Large language model applications",
    ],
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://surendravarikallu.dev/#website",
    "url": "https://surendravarikallu.dev",
    "name": "Surendra Varikallu Portfolio",
    "description": "Portfolio of Surendra Varikallu — Full-Stack Software Engineer",
    "author": {
      "@id": "https://surendravarikallu.dev/#person",
    },
    "inLanguage": "en-US",
  };

  const profilePageSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": "https://surendravarikallu.dev/#profilepage",
    "url": "https://surendravarikallu.dev",
    "name": "Surendra Varikallu | Full-Stack Software Engineer",
    "mainEntity": {
      "@id": "https://surendravarikallu.dev/#person",
    },
    "dateCreated": "2025-01-01T00:00:00Z",
    "dateModified": new Date().toISOString(),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }}
      />
    </>
  );
}

