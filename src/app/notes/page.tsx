import type { Metadata } from "next";
import Link from "next/link";
import EditorialFooter from "@/app/components/editorial/EditorialFooter";
import EditorialHeader from "@/app/components/editorial/EditorialHeader";
import ExternalLink from "@/app/components/ui/ExternalLink";
import {
  getPublicAuthoredPublication,
  notesPageData,
  siteConfig,
} from "@/data/portfolio";
import { getAllPosts } from "@/lib/mdx";
import styles from "./NotesPage.module.scss";

export const metadata: Metadata = {
  title: notesPageData.eyebrow,
  description: notesPageData.metadata.description,
  alternates: {
    canonical: "/notes",
  },
  openGraph: {
    title: `${notesPageData.eyebrow} — ${siteConfig.author}`,
    description: notesPageData.metadata.openGraphDescription,
    url: `${siteConfig.url}/notes`,
    type: "website",
  },
};

export default function NotesPage() {
  const posts = getAllPosts();

  return (
    <>
      <EditorialHeader
        eyebrow={notesPageData.eyebrow}
        title={notesPageData.title}
        introduction={notesPageData.introduction}
      />

      <main id="main-content" className={styles.page}>
        <nav className={styles.thread} aria-label={notesPageData.threadLabel}>
          {notesPageData.groups.map((group) => (
            <a href={`#${group.slug}`} key={group.slug}>
              {group.title}
            </a>
          ))}
        </nav>

        {notesPageData.groups.map((group) => {
          const publication =
            "publicationSlug" in group
              ? getPublicAuthoredPublication(group.publicationSlug)
              : undefined;

          return (
            <section className={styles.group} id={group.slug} key={group.slug}>
              <header>
                <h2>{group.title}</h2>
                <p>{group.introduction}</p>
                {publication && (
                  <ExternalLink href={publication.href} className={styles.cta}>
                    {publication.cta}
                  </ExternalLink>
                )}
              </header>

              <div>
                <ul className={styles.posts}>
                  {posts
                    .filter((post) =>
                      (group.postSlugs as readonly string[]).includes(
                        post.slug,
                      ),
                    )
                    .sort(
                      (a, b) =>
                        (group.postSlugs as readonly string[]).indexOf(a.slug) -
                        (group.postSlugs as readonly string[]).indexOf(b.slug),
                    )
                    .map((post) => (
                      <li key={post.slug}>
                        <Link href={`/writing/${post.slug}`}>
                          <h3>{post.title}</h3>
                          <p>{post.description}</p>
                          <span>{post.readingTime} min read</span>
                        </Link>
                      </li>
                    ))}
                </ul>

                {group.learnings.length > 0 && (
                  <div className={styles.learnings}>
                    <p className={styles.label}>
                      {notesPageData.learningsLabel}
                    </p>
                    <ul>
                      {group.learnings.map((learning) => (
                        <li key={learning.title}>
                          <h3>{learning.title}</h3>
                          <p>{learning.body}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>
      <EditorialFooter />
    </>
  );
}
