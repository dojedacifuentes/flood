"use client";

import { useEffect, useRef } from "react";
import { OceanLight } from "./OceanLight";
import { OceanParticles } from "./OceanParticles";
import { OceanVideo } from "./OceanVideo";
import styles from "./OceanBackground.module.css";

export function OceanBackground() {
  const backgroundRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const background = backgroundRef.current;
    if (!background) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const applyPosition = () => {
      frame = 0;
      currentX += (targetX - currentX) * 0.065;
      currentY += (targetY - currentY) * 0.065;

      background.style.setProperty("--video-x", `${(-currentX * 0.48).toFixed(2)}px`);
      background.style.setProperty("--video-y", `${(-currentY * 0.42).toFixed(2)}px`);
      background.style.setProperty("--fog-x", `${(currentX * 0.3).toFixed(2)}px`);
      background.style.setProperty("--fog-y", `${(currentY * 0.24).toFixed(2)}px`);
      background.style.setProperty("--light-x", `${(currentX * 0.72).toFixed(2)}px`);
      background.style.setProperty("--light-y", `${(currentY * 0.62).toFixed(2)}px`);
      background.style.setProperty("--particle-x", `${currentX.toFixed(2)}px`);
      background.style.setProperty("--particle-y", `${currentY.toFixed(2)}px`);

      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        frame = window.requestAnimationFrame(applyPosition);
      }
    };

    const requestPosition = () => {
      if (!frame) frame = window.requestAnimationFrame(applyPosition);
    };

    const resetPosition = () => {
      targetX = 0;
      targetY = 0;
      requestPosition();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
      const normalizedX = event.clientX / window.innerWidth - 0.5;
      const normalizedY = event.clientY / window.innerHeight - 0.5;
      targetX = normalizedX * 14;
      targetY = normalizedY * 10;
      requestPosition();
    };

    const handlePreferenceChange = () => {
      if (!finePointer.matches || reducedMotion.matches) resetPosition();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", resetPosition);
    finePointer.addEventListener("change", handlePreferenceChange);
    reducedMotion.addEventListener("change", handlePreferenceChange);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", resetPosition);
      finePointer.removeEventListener("change", handlePreferenceChange);
      reducedMotion.removeEventListener("change", handlePreferenceChange);
    };
  }, []);

  return (
    <div ref={backgroundRef} className={styles.background} aria-hidden="true">
      <div className={styles.fallback} />
      <div className={styles.videoMotion}>
        <OceanVideo />
      </div>
      <div className={styles.colorGrade} />
      <div className={styles.depthFog} />
      <OceanLight />
      <OceanParticles />
      <div className={styles.vignette} />
      <div className={styles.noise} />
    </div>
  );
}
