import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "../../../lib/guides";
import { pageMetadata } from "../../../lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return guides.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find(item => item.slug === slug);
  return guide && pageMetadata(guide.title, guide.description, "/guides/" + slug);
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find(item => item.slug === slug);
  if (!guide) notFound();
  return <article className="wrap page prose">
    <Link href="/guides">← Tous les guides</Link>
    <h1>{guide.title}</h1>
    <p className="lead">{guide.description}</p>
    {guide.sections.map(([title, copy]) => <section key={title}><h2>{title}</h2><p>{copy}</p></section>)}
    <Link className="button primary" href={guide.path}>{guide.action} ↗</Link>
  </article>;
}
