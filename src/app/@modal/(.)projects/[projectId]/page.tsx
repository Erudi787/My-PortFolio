import { notFound } from 'next/navigation';
import OrderTable from '@/variant/cafe/OrderTable';
import { projectsData } from '../../../../../lib/data';

// Prebuilt for every project so opening one in place costs no function invocation.
export function generateStaticParams() {
  return projectsData.map((p) => ({ projectId: p.slug }));
}

// Soft navigation to /projects/<slug> lands here instead of the full page, so
// the dish is "served" over the cafe. A direct visit to the same URL renders the
// static page at (portfolio-sections)/projects/[projectId].
export default async function InterceptedProject({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const project = projectsData.find((p) => p.slug === projectId);
  if (!project) notFound();
  const index = projectsData.findIndex((p) => p.slug === projectId) + 1;
  return <OrderTable project={project} orderNo={index} />;
}
