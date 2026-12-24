import Link from "next/link";
import { directionData } from "@/data/portfolio";
import styles from "./Story.module.scss";

export default function Direction() {
  return (
    <section id="direction" className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.split}>
          <div>
            <span className="section__label">{directionData.eyebrow}</span>
            <h2>{directionData.title}</h2>
          </div>
          <div className={styles.prose}>
            {directionData.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>

        <ol className={styles.columns}>
          {directionData.horizons.map((horizon) => (
            <li key={horizon.label}>
              <span className={styles.when}>{horizon.label}</span>
              <h3>{horizon.title}</h3>
              <p>{horizon.body}</p>
            </li>
          ))}
        </ol>

        <Link href={directionData.cta.href} className={styles.cta}>
          {directionData.cta.label} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
