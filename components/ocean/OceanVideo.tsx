"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./OceanBackground.module.css";

const SOURCE = "/videos/ocean.mp4";
const CROSSFADE_LEAD_SECONDS = 1.05;
const CROSSFADE_DURATION_MS = 900;

function playQuietly(video: HTMLVideoElement): void {
  void video.play().catch(() => {
    // A later pointer or keyboard interaction retries autoplay.
  });
}

export function OceanVideo() {
  const videosRef = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([
    null,
    null,
  ]);
  const readyRef = useRef<[boolean, boolean]>([false, false]);
  const durationRef = useRef(0);
  const activeIndexRef = useRef<0 | 1>(0);
  const crossfadeCapableRef = useRef(true);
  const reducedMotionRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = reducedMotion.matches;

    let destroyed = false;
    let transitioning = false;
    let monitorFrame = 0;
    let crossfadeFrame = 0;
    let transitionTimer = 0;

    const videos = () => videosRef.current;

    const clearTransitionWork = () => {
      window.cancelAnimationFrame(crossfadeFrame);
      window.clearTimeout(transitionTimer);
      crossfadeFrame = 0;
      transitionTimer = 0;
      transitioning = false;
    };

    const normalizePlayers = () => {
      clearTransitionWork();
      const players = videos();
      const activeIndex = activeIndexRef.current;
      players.forEach((player, index) => {
        if (!player) return;
        player.style.opacity = index === activeIndex ? "1" : "0";
        if (index !== activeIndex) {
          player.pause();
          try {
            player.currentTime = 0;
          } catch {
            // Metadata may not be available yet; zero is already the default.
          }
        }
      });
    };

    const beginCrossfade = () => {
      if (
        destroyed ||
        transitioning ||
        reducedMotionRef.current ||
        !crossfadeCapableRef.current
      ) {
        return;
      }

      const players = videos();
      const outgoingIndex = activeIndexRef.current;
      const incomingIndex = (outgoingIndex === 0 ? 1 : 0) as 0 | 1;
      const outgoing = players[outgoingIndex];
      const incoming = players[incomingIndex];

      if (!outgoing || !incoming || !readyRef.current[incomingIndex] || incoming.readyState < 2) {
        return;
      }

      transitioning = true;
      incoming.style.opacity = "0";

      try {
        incoming.currentTime = 0;
      } catch {
        transitioning = false;
        return;
      }

      void incoming
        .play()
        .then(() => {
          if (destroyed) return;
          crossfadeFrame = window.requestAnimationFrame(() => {
            incoming.style.opacity = "1";
            outgoing.style.opacity = "0";
            // The incoming video owns the loop as soon as the fade begins.
            // Updating this immediately keeps visibility resync and throttled
            // background timers from reviving the outgoing player.
            activeIndexRef.current = incomingIndex;

            transitionTimer = window.setTimeout(() => {
              outgoing.pause();
              try {
                outgoing.currentTime = 0;
              } catch {
                // The native loop remains the safe fallback.
              }
              transitioning = false;
              transitionTimer = 0;
            }, CROSSFADE_DURATION_MS);
          });
        })
        .catch(() => {
          incoming.pause();
          incoming.style.opacity = "0";
          outgoing.style.opacity = "1";
          transitioning = false;
          crossfadeCapableRef.current = false;
        });
    };

    const monitorLoop = () => {
      monitorFrame = 0;
      if (destroyed || document.hidden || reducedMotionRef.current) return;

      const active = videos()[activeIndexRef.current];
      const duration =
        durationRef.current || (active && Number.isFinite(active.duration) ? active.duration : 0);

      if (
        active &&
        duration > CROSSFADE_LEAD_SECONDS * 2 &&
        duration - active.currentTime <= CROSSFADE_LEAD_SECONDS &&
        duration - active.currentTime > 0.08
      ) {
        beginCrossfade();
      }

      monitorFrame = window.requestAnimationFrame(monitorLoop);
    };

    const startMonitor = () => {
      if (!monitorFrame && !document.hidden && !reducedMotionRef.current) {
        monitorFrame = window.requestAnimationFrame(monitorLoop);
      }
    };

    const retryPlayback = () => {
      if (document.hidden || reducedMotionRef.current) return;
      const active = videos()[activeIndexRef.current];
      if (active?.paused) playQuietly(active);
      startMonitor();
    };

    const handleVisibility = () => {
      window.cancelAnimationFrame(monitorFrame);
      monitorFrame = 0;
      normalizePlayers();

      const active = videos()[activeIndexRef.current];
      if (document.hidden || reducedMotionRef.current) {
        videos().forEach((video) => video?.pause());
      } else if (active) {
        playQuietly(active);
        startMonitor();
      }
    };

    const handleMotionChange = () => {
      reducedMotionRef.current = reducedMotion.matches;
      normalizePlayers();
      const active = videos()[activeIndexRef.current];

      if (reducedMotion.matches) {
        window.cancelAnimationFrame(monitorFrame);
        monitorFrame = 0;
        videos().forEach((video) => video?.pause());
        if (active) {
          try {
            active.currentTime = 0;
          } catch {
            // The frame will settle at the earliest available position.
          }
        }
      } else if (active && !document.hidden) {
        playQuietly(active);
        startMonitor();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pointerdown", retryPlayback, { passive: true });
    window.addEventListener("keydown", retryPlayback);
    reducedMotion.addEventListener("change", handleMotionChange);

    if (reducedMotion.matches) handleMotionChange();
    else {
      retryPlayback();
      startMonitor();
    }

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(monitorFrame);
      clearTransitionWork();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointerdown", retryPlayback);
      window.removeEventListener("keydown", retryPlayback);
      reducedMotion.removeEventListener("change", handleMotionChange);
      videos().forEach((video) => video?.pause());
    };
  }, []);

  const handleLoadedMetadata = (video: HTMLVideoElement) => {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      durationRef.current = video.duration;
    }
  };

  const handleReady = (index: 0 | 1, video: HTMLVideoElement) => {
    readyRef.current[index] = true;
    if (index === 0) {
      setIsReady(true);
      setHasFailed(false);
      if (reducedMotionRef.current || document.hidden) {
        video.pause();
        if (reducedMotionRef.current) {
          try {
            video.currentTime = 0;
          } catch {
            // The browser will display the earliest decoded frame.
          }
        }
      } else if (activeIndexRef.current === index) {
        playQuietly(video);
      }
    }
  };

  const handleError = (index: 0 | 1) => {
    if (index === 0) setHasFailed(true);
    else crossfadeCapableRef.current = false;
  };

  const handlePlay = (video: HTMLVideoElement) => {
    if (document.hidden || reducedMotionRef.current) video.pause();
  };

  return (
    <div
      className={`${styles.videoSet} ${isReady && !hasFailed ? styles.videoReady : ""} ${
        hasFailed ? styles.videoFailed : ""
      }`}
    >
      {([0, 1] as const).map((index) => (
        <video
          key={index}
          ref={(node) => {
            videosRef.current[index] = node;
          }}
          className={styles.video}
          style={{ opacity: index === 0 ? 1 : 0 }}
          src={SOURCE}
          autoPlay={index === 0}
          muted
          loop
          playsInline
          preload="auto"
          controls={false}
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          onLoadedMetadata={(event) => handleLoadedMetadata(event.currentTarget)}
          onLoadedData={(event) => handleReady(index, event.currentTarget)}
          onCanPlay={(event) => handleReady(index, event.currentTarget)}
          onPlay={(event) => handlePlay(event.currentTarget)}
          onError={() => handleError(index)}
        />
      ))}
    </div>
  );
}
