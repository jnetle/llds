import type { Metadata } from 'next';
import { PropsWithChildren } from 'react';
import { pageOpenGraph } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Services',
  description:
    'New home construction, renovations, and full service interior design — from plans and selections through furnishing and installation.',
  alternates: { canonical: '/services' },
  openGraph: pageOpenGraph({
    title: 'Services — Laurel Leaf Design Studio',
    description: 'New home construction, renovations, and full service interior design.',
    path: '/services'
  })
};

export default function ServicesLayout({ children }: PropsWithChildren) {
  return children;
}
