import Link from "next/link";
import { howIWorkData } from "@/data/portfolio";
import ExternalLink from "../ui/ExternalLink";
import styles from "./Story.module.scss";

export default function HowIWork() {
  const { shift } = howIWorkData;

  return (
    <section id="how-i-work" className={`${styles.section} ${styles.raised}`}>
      <div className={styles.inner}>
        <div className={styles.split}>
          <div>
            <span className="section__label">{howIWorkData.eyebrow}</span>
            <h2>{howIWorkData.title}</h2>
          </div>
          <div className={styles.prose}>
            <p>
              {shift.before}{" "}
              <ExternalLink href={shift.source.href}>
                {shift.source.label}
              </ExternalLink>
              {shift.after}
            </p>
            <p>{howIWorkData.body}</p>
          </div>
        </div>

        <ol className={styles.columns}>
          {howIWorkData.steps.map((step, index) => (
            <li key={step.title}>
              <span className={styles.when}>{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>

        <Link href={howIWorkData.cta.href} className={styles.cta}>
          {howIWorkData.cta.label} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
