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
          <h1 id="ocean-title">hola danielle</h1>
          <p className={styles.contemplativeCopy}>
            <strong>te guardé unos tonos de azul aquí</strong>
          </p>
          <button
            className={styles.enterButton}
            type="button"
            onClick={() => setImmersed(true)}
            aria-label="Tocar el mar y ocultar el texto"
          >
            <span>toca el mar</span>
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
