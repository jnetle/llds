import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PROJECTS, formatLocationLong, getProject } from '@/lib/projects';
import { ProjectDetail } from '@/components/ProjectDetail';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema, projectSchema } from '@/lib/schema';
import { pageOpenGraph } from '@/lib/seo';

export function generateStaticParams() {
  return PROJECTS.map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};

  const url = `/projects/${project.slug}`;

  return {
    // Bare title — app/layout.tsx's template appends the studio name.
    title: `${project.title}, ${project.location}`,
    description: project.summary,
    alternates: { canonical: url },
    openGraph: pageOpenGraph({
      title: `${project.title} — Laurel Leaf Design Studio`,
      description: project.summary,
      path: url,
      type: 'article',
      // The sibling opengraph-image.tsx is this segment's own card.
      hasOwnImage: true
    })
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const idx = PROJECTS.indexOf(project);
  const neighbour = (step: number) => {
    const { slug, title } = PROJECTS[(idx + step + PROJECTS.length) % PROJECTS.length];
    return { slug, title };
  };

  return (
    <>
      <JsonLd
        data={[
          projectSchema(project),
          breadcrumbSchema([
            ['Projects', '/projects'],
            [project.title, `/projects/${project.slug}`]
          ])
        ]}
      />
      <ProjectDetail
        key={project.slug}
        project={project}
        locationLong={formatLocationLong(project.location)}
        prev={neighbour(-1)}
        next={neighbour(1)}
      />
    </>
  );
}
