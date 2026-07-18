"use client";

import { useState } from "react";
import styles from "./OceanBackground.module.css";
import { OCEAN_AUDIO_EVENT, type OceanAudioDetail } from "./oceanAudio";

export function OceanInterface() {
  const [immersed, setImmersed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const handleSoundToggle = () => {
    const enabled = !soundEnabled;

    window.dispatchEvent(
      new CustomEvent<OceanAudioDetail>(OCEAN_AUDIO_EVENT, {
        detail: { enabled },
      }),
    );
    setSoundEnabled(enabled);
  };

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
          <div className={styles.interfaceActions}>
            <button
              className={styles.enterButton}
              type="button"
              onClick={() => setImmersed(true)}
              aria-label="Tocar el mar y ocultar el texto"
            >
              <span>toca el mar</span>
              <span className={styles.buttonLine} aria-hidden="true" />
            </button>
            <button
              className={`${styles.enterButton} ${styles.soundButton} ${
                soundEnabled ? styles.soundButtonActive : ""
              }`}
              type="button"
              onClick={handleSoundToggle}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Silenciar el mar" : "Escuchar el mar"}
            >
              <span className={styles.audioBars} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>{soundEnabled ? "silenciar el mar" : "escuchar el mar"}</span>
            </button>
          </div>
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
