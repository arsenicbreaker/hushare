import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { PAGES } from "@/docs";
import { docPath, sectionId } from "@/docs/parts";

type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;
export const generateStaticParams = () => PAGES.map(({ slug }) => ({ slug: slug ? [slug] : [] }));

const find = async ({ params }: Props) => {
  const { slug = [] } = await params;
  return PAGES.findIndex((page) => page.slug === slug.join("/"));
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = PAGES[await find(props)];
  if (!page) return {};
  return { title: `${page.name} | Hushare docs`, description: page.lead, alternates: { canonical: docPath(page.slug) } };
}

export default async function Doc(props: Props) {
  const at = await find(props);
  const page = PAGES[at];
  if (!page) notFound();
  const [before, after] = [PAGES[at - 1], PAGES[at + 1]];
  return (
    <>
      <main className="doc">
        <h1>{page.name}</h1>
        <p className="doc-lead">{page.lead}</p>
        {page.sections.map(([title, body]) => (
          <section key={title} id={sectionId(title)}>
            <h2>{title}</h2>
            {body}
          </section>
        ))}
        <nav className="doc-turn" aria-label="Next and previous page">
          {before && (
            <Link href={docPath(before.slug)} rel="prev">
              <Icon name="back" size={20} />
              <span>
                <small>Previous</small> {before.name}
              </span>
            </Link>
          )}
          {after && (
            <Link href={docPath(after.slug)} rel="next">
              <span>
                <small>Next</small> {after.name}
              </span>
              <Icon name="next" size={20} />
            </Link>
          )}
        </nav>
      </main>
      <aside className="doc-toc" aria-label="On this page">
        <b>On this page</b>
        <ul>
          {page.sections.map(([title]) => (
            <li key={title}>
              <a href={`#${sectionId(title)}`}>{title}</a>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
