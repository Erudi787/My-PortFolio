// Schema.org data for search engines and AI answer engines: who the site is
// about (Person) and the site itself (WebSite), plus one entry per project page.
import type { Project } from '../../lib/data';
import { profile, skillGroups } from '../../lib/profile';
import { SITE_NAME, SITE_URL, SOCIALS } from '../../lib/site';

const PERSON_ID = `${SITE_URL}/#person`;

function JsonLd({ data }: { data: object }) {
  // `<` is escaped so text in the data can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export function SiteJsonLd() {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Person',
            '@id': PERSON_ID,
            name: profile.name,
            url: SITE_URL,
            jobTitle: 'Full-Stack Developer',
            description: profile.headline,
            address: { '@type': 'PostalAddress', addressLocality: 'Cebu', addressCountry: 'PH' },
            sameAs: [SOCIALS.github, SOCIALS.linkedin],
            knowsAbout: skillGroups.flatMap((g) => g.skills),
          },
          {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            url: SITE_URL,
            name: SITE_NAME,
            inLanguage: 'en',
            author: { '@id': PERSON_ID },
          },
        ],
      }}
    />
  );
}

export function ProjectJsonLd({ project }: { project: Project }) {
  const url = `${SITE_URL}/projects/${project.slug}`;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': project.githubUrl ? 'SoftwareSourceCode' : 'CreativeWork',
        name: project.title,
        description: project.shortDescription,
        url,
        ...(project.year ? { dateCreated: project.year } : {}),
        ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
        ...(project.imageUrl ? { image: `${SITE_URL}${project.imageUrl}` } : {}),
        keywords: project.techStack.join(', '),
        author: { '@id': PERSON_ID },
        isPartOf: { '@id': `${SITE_URL}/#website` },
      }}
    />
  );
}
