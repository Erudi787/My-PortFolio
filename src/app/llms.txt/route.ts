// /llms.txt: a plain-text summary of the site for AI assistants and answer
// engines (https://llmstxt.org). Built from the same data as the pages.
import { projectsData } from '../../../lib/data';
import { experiences } from '../../../lib/experience';
import { profile, skillGroups } from '../../../lib/profile';
import { SITE_URL, SOCIALS } from '../../../lib/site';

export const dynamic = 'force-static';

export function GET() {
  const lines = [
    `# ${profile.name}`,
    '',
    `> ${profile.headline}, based in ${profile.location}. Freelancing and open to full-time roles.`,
    '',
    ...profile.bio,
    '',
    '## Pages',
    `- [About](${SITE_URL}/about): background and how I work`,
    `- [Experience](${SITE_URL}/experience): work history`,
    `- [Projects](${SITE_URL}/projects): case studies`,
    `- [Skills](${SITE_URL}/skills): languages, frameworks and tools`,
    `- [Contact](${SITE_URL}/contact): send a message`,
    `- [Resume (PDF)](${SITE_URL}/resume/Elwison%20Denampo%20Resume.pdf)`,
    '',
    '## Experience',
    ...experiences.map((e) => `- ${e.title}, ${e.company} (${e.period}, ${e.location})`),
    '',
    '## Projects',
    ...projectsData.map((p) => `- [${p.title}](${SITE_URL}/projects/${p.slug}): ${p.shortDescription}`),
    '',
    '## Skills',
    ...skillGroups.map((g) => `- ${g.title}: ${g.skills.join(', ')}`),
    '',
    '## Links',
    `- GitHub: ${SOCIALS.github}`,
    `- LinkedIn: ${SOCIALS.linkedin}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
