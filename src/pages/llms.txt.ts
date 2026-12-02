/* /llms.txt — a plain-text summary of the site for AI assistants and answer engines. */
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { business } from '../lib/content/business';

export const prerender = true;

export const GET: APIRoute = async () => {
  const services = (await getCollection('services')).sort((a, b) => a.data.order - b.data.order);
  const a = business.address;
  const lines = [
    `# ${business.name}`,
    '',
    `> ${business.description}`,
    '',
    `${business.name} is a by-appointment boutique medspa in ${a.locality}, ${a.region}, led by ${business.founder.name}, ${business.founder.credentials}. This is a concept demo, not a real business.`,
    '',
    '## Services',
    '',
    ...services.map((s) => `- [${s.data.name}](${business.url}/services/${s.id}): ${s.data.landing.description}`),
    '',
    '## Pages',
    '',
    `- [Our Story](${business.url}/about): the founder and team`,
    `- [Memberships](${business.url}/memberships): monthly Glow memberships for facials, injectables, and retail`,
    `- [Shop](${business.url}/shop): medical-grade skincare retailers`,
    `- [FAQ](${business.url}/faq): consultations, payment, memberships, and treatments`,
    `- [Policies](${business.url}/policies): appointment, cancellation, and return policies`,
    `- [Blog](${business.url}/blog): skincare, injectables, and wellness articles`,
    `- [Contact](${business.url}/contact): location, phone, and booking`,
    '',
    '## Contact',
    '',
    `- Address: ${a.street}, ${a.locality}, ${a.region} ${a.postalCode}`,
    `- Phone: ${business.phone}`,
    `- Email: ${business.email}`,
    '- Visits are by appointment only.',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
