"use client";

import { useEffect, useRef } from "react";
import styles from "./OceanBackground.module.css";

type Particle = {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speedX: number;
  speedY: number;
  wobble: number;
  phase: number;
  depth: number;
  sprite: number;
};

const PARTICLE_COLORS = [
  [196, 228, 221],
  [151, 204, 202],
  [218, 235, 225],
] as const;

function makeSprite(color: readonly [number, number, number], softness: number) {
  const sprite = document.createElement("canvas");
  const size = 48;
  sprite.width = size;
  sprite.height = size;
  const context = sprite.getContext("2d");
  if (!context) return sprite;

  const gradient = context.createRadialGradient(24, 24, 0, 24, 24, 22);
  gradient.addColorStop(0, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${0.5 - softness})`);
  gradient.addColorStop(0.18, `rgba(${color[0]}, ${color[1]}, ${color[2]}, .2)`);
  gradient.addColorStop(0.55, `rgba(${color[0]}, ${color[1]}, ${color[2]}, .055)`);
  gradient.addColorStop(1, `rgba(${color[0]}, ${color[1]}, ${color[2]}, 0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return sprite;
}

function particleCount(width: number) {
  if (width < 640) return 24;
  if (width < 900) return 32;
  if (width < 1440) return 46;
  return 58;
}

export function OceanParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sprites = PARTICLE_COLORS.map((color, index) => makeSprite(color, index * 0.055));
    const particles: Particle[] = [];
    let width = 1;
    let height = 1;
    let animationFrame = 0;
    let resizeFrame = 0;
    let lastTime = performance.now();

    const seedParticles = () => {
      const count = particleCount(width);
      particles.length = 0;
      for (let index = 0; index < count; index += 1) {
        const depth = 0.35 + Math.random() * 0.65;
        particles.push({
          x: Math.random(),
          y: Math.random(),
          size: (1.6 + Math.random() * 4.8) * depth,
          alpha: 0.13 + Math.random() * 0.28,
          speedX: (Math.random() - 0.5) * 0.0045 * depth,
          speedY: (0.002 + Math.random() * 0.0055) * depth,
          wobble: 0.00045 + Math.random() * 0.0014,
          phase: Math.random() * Math.PI * 2,
          depth,
          sprite: index % sprites.length,
        });
      }
    };

    const draw = (time: number, animate: boolean) => {
      const delta = Math.min(0.05, Math.max(0, (time - lastTime) / 1000));
      lastTime = time;
      context.clearRect(0, 0, width, height);

      particles.forEach((particle) => {
        if (animate) {
          particle.phase += delta * (0.22 + particle.depth * 0.16);
          particle.x +=
            particle.speedX * delta + Math.sin(particle.phase) * particle.wobble * delta;
          particle.y -= particle.speedY * delta;

          if (particle.y < -0.03) {
            particle.y = 1.03;
            particle.x = Math.random();
          }
          if (particle.x < -0.03) particle.x = 1.03;
          if (particle.x > 1.03) particle.x = -0.03;
        }

        const pulse = 0.88 + Math.sin(particle.phase * 0.7) * 0.12;
        const renderedSize = particle.size * (1.8 + particle.depth * 1.15);
        context.globalAlpha = particle.alpha * pulse;
        context.drawImage(
          sprites[particle.sprite],
          particle.x * width - renderedSize / 2,
          particle.y * height - renderedSize / 2,
          renderedSize,
          renderedSize,
        );
      });

      context.globalAlpha = 1;
    };

    const tick = (time: number) => {
      animationFrame = 0;
      if (document.hidden || reducedMotion.matches) return;
      draw(time, true);
      animationFrame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!animationFrame && !document.hidden && !reducedMotion.matches) {
        lastTime = performance.now();
        animationFrame = window.requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    };

    const resize = () => {
      resizeFrame = 0;
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(bounds.width));
      const nextHeight = Math.max(1, Math.round(bounds.height));
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const countChanged = particleCount(nextWidth) !== particleCount(width);

      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!particles.length || countChanged) seedParticles();
      draw(performance.now(), false);
    };

    const requestResize = () => {
      if (!resizeFrame) resizeFrame = window.requestAnimationFrame(resize);
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else if (reducedMotion.matches) draw(performance.now(), false);
      else start();
    };

    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        stop();
        draw(performance.now(), false);
      } else {
        start();
      }
    };

    const observer = new ResizeObserver(requestResize);
    observer.observe(canvas);
    window.addEventListener("orientationchange", requestResize);
    document.addEventListener("visibilitychange", handleVisibility);
    reducedMotion.addEventListener("change", handleMotionChange);
    resize();
    if (!reducedMotion.matches) start();

    return () => {
      stop();
      window.cancelAnimationFrame(resizeFrame);
      observer.disconnect();
      window.removeEventListener("orientationchange", requestResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotion.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div className={styles.particleLayer} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.particleCanvas} />
    </div>
  );
}
