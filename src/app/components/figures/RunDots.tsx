import { quietRunsData } from "@/data/portfolio";
import styles from "./RunDots.module.scss";

const RUNS = 100;

// A seeded shuffle, so exactly `speakRate` squares light up, scattered, and
// every build draws the same picture.
const position = Array.from({ length: RUNS }, (_, index) => index);
for (let last = RUNS - 1, seed = 2026; last > 0; last -= 1) {
  seed = (seed * 48271) % 2147483647;
  const pick = seed % (last + 1);
  [position[last], position[pick]] = [position[pick], position[last]];
}

export default function RunDots() {
  return (
    <figure className={styles.figure}>
      <div className={styles.samples}>
        {quietRunsData.samples.map((sample) => (
          <div key={sample.label} className={styles.sample}>
            <p className={styles.reading}>
              <strong>{sample.speakRate}%</strong>
              <span>of runs sent a message</span>
            </p>
            <div className={styles.grid} aria-hidden="true">
              {Array.from({ length: RUNS }, (_, index) => (
                <span
                  key={index}
                  data-lit={position[index] < sample.speakRate || undefined}
                />
              ))}
            </div>
            <p className={styles.label}>
              {sample.label} · {sample.accounts} accounts
            </p>
          </div>
        ))}
      </div>
      <figcaption>
        {quietRunsData.legend} {quietRunsData.caveat}
      </figcaption>
    </figure>
  );
}
