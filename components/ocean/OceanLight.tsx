import styles from "./OceanBackground.module.css";

export function OceanLight() {
  return (
    <>
      <div className={styles.lightLayer} aria-hidden="true">
        <span className={styles.lightBloom} />
        <span className={`${styles.lightRay} ${styles.lightRayOne}`} />
        <span className={`${styles.lightRay} ${styles.lightRayTwo}`} />
        <span className={`${styles.lightRay} ${styles.lightRayThree}`} />
      </div>
      <div className={styles.caustics} aria-hidden="true">
        <span className={styles.causticFieldOne} />
        <span className={styles.causticFieldTwo} />
      </div>
    </>
  );
}
