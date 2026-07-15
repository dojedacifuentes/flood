"use client";

import { useState } from "react";
import styles from "./OceanBackground.module.css";

export function OceanInterface() {
  const [immersed, setImmersed] = useState(false);

  return (
    <>
      <section
        className={`${styles.interfaceLayer} ${immersed ? styles.interfaceHidden : ""}`}
        aria-labelledby="ocean-title"
        aria-hidden={immersed}
        inert={immersed}
      >
        <div className={styles.interfaceContent}>
          <p className={styles.eyebrow}>Una pausa bajo el agua</p>
          <h1 id="ocean-title">Bajo la superficie</h1>
          <p className={styles.contemplativeCopy}>
            Hay lugares que solo existen cuando dejamos de apresurarnos.
          </p>
          <button
            className={styles.enterButton}
            type="button"
            onClick={() => setImmersed(true)}
            aria-label="Ocultar el texto y contemplar el mar"
          >
            <span>Entrar</span>
            <span className={styles.buttonLine} aria-hidden="true" />
          </button>
        </div>
      </section>

      {immersed ? (
        <button
          className={`${styles.returnButton} ${styles.returnVisible}`}
          type="button"
          onClick={() => setImmersed(false)}
          aria-label="Volver a mostrar el texto"
        >
          <span aria-hidden="true" />
        </button>
      ) : null}
    </>
  );
}
