import type { Metadata } from 'next';
import { Contact } from '@/variant';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Get in touch with Elwison Denampo — full-stack developer based in Cebu, Philippines. Open to roles, freelance projects, and collaborations.',
};

export default function ContactPage() {
  return <Contact />;
}
