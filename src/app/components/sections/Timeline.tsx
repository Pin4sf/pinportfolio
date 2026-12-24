import Link from "next/link";
import { homepageData, timelineData } from "@/data/portfolio";
import styles from "./Timeline.module.scss";

export default function Timeline() {
  const { cta } = homepageData.chapters;

  return (
    <section id="experience" className={styles.section}>
      <header className={styles.header}>
        <div>
          <span className="section__label">Experience</span>
          <h2>What each chapter made me ask.</h2>
        </div>
        <Link href={cta.href} className={styles.all}>
          {cta.label} <span aria-hidden="true">→</span>
        </Link>
      </header>

      <ol className={styles.chapters}>
        {timelineData.map((entry) => (
          <li key={entry.slug} className={styles.chapter}>
            <p className={styles.date}>{entry.dateRange ?? entry.year}</p>
            <div className={styles.place}>
              <h3>{entry.organization}</h3>
              <p>{entry.title}</p>
            </div>
            <p className={styles.question}>
              {entry.nextQuestion ?? entry.description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
