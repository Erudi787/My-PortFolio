import type { Metadata } from 'next';
import { Contact } from '@/variant';
import { pageMetadata } from '../../../../lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Contact',
  description:
    'Get in touch with Elwison Denampo — full-stack developer based in Cebu, Philippines. Open to roles, freelance projects, and collaborations.',
  path: '/contact',
});

export default function ContactPage() {
  return <Contact />;
}
