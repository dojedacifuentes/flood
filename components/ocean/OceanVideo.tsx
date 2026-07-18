"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./OceanBackground.module.css";
import { OCEAN_AUDIO_EVENT, type OceanAudioDetail } from "./oceanAudio";

const SOURCE = "/videos/ocean.mp4";
const CROSSFADE_LEAD_SECONDS = 1.05;
const CROSSFADE_DURATION_MS = 900;
const OCEAN_VOLUME = 0.36;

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
  const soundEnabledRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = reducedMotion.matches;

    let destroyed = false;
    let transitioning = false;
    let monitorFrame = 0;
    let crossfadeFrame = 0;
    let audioFrame = 0;
    let transitionTimer = 0;

    const videos = () => videosRef.current;

    const mutePlayer = (video: HTMLVideoElement) => {
      video.volume = 0;
      video.muted = true;
    };

    const animateAudio = (
      targets: Array<{ video: HTMLVideoElement; volume: number }>,
      duration: number,
      onComplete?: () => void,
    ) => {
      window.cancelAnimationFrame(audioFrame);
      audioFrame = 0;

      const startedAt = window.performance.now();
      const startingVolumes = targets.map(({ video }) => video.volume);

      targets.forEach(({ video, volume }) => {
        if (volume > 0 || video.volume > 0) video.muted = false;
      });

      const step = (now: number) => {
        if (destroyed) return;

        const progress = Math.min((now - startedAt) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;

        targets.forEach(({ video, volume }, index) => {
          const nextVolume =
            startingVolumes[index] +
            (volume - startingVolumes[index]) * easedProgress;
          video.volume = Math.min(1, Math.max(0, nextVolume));
        });

        if (progress < 1) {
          audioFrame = window.requestAnimationFrame(step);
        } else {
          audioFrame = 0;
          onComplete?.();
        }
      };

      audioFrame = window.requestAnimationFrame(step);
    };

    const clearTransitionWork = () => {
      window.cancelAnimationFrame(crossfadeFrame);
      window.cancelAnimationFrame(audioFrame);
      window.clearTimeout(transitionTimer);
      crossfadeFrame = 0;
      audioFrame = 0;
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
        if (index === activeIndex) {
          player.muted = !soundEnabledRef.current;
          player.volume = soundEnabledRef.current ? OCEAN_VOLUME : 0;
        } else {
          player.pause();
          mutePlayer(player);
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

      if (soundEnabledRef.current) {
        outgoing.muted = false;
        outgoing.volume = Math.max(outgoing.volume, OCEAN_VOLUME);
        // Start the second player muted so its delayed play remains compatible
        // with autoplay policies; it becomes audible only after playback starts.
        incoming.muted = true;
        incoming.volume = 0;
      } else {
        mutePlayer(incoming);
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

            if (soundEnabledRef.current) {
              incoming.muted = false;
              animateAudio(
                [
                  { video: outgoing, volume: 0 },
                  { video: incoming, volume: OCEAN_VOLUME },
                ],
                CROSSFADE_DURATION_MS,
                () => mutePlayer(outgoing),
              );
            }

            transitionTimer = window.setTimeout(() => {
              outgoing.pause();
              mutePlayer(outgoing);
              incoming.muted = !soundEnabledRef.current;
              incoming.volume = soundEnabledRef.current ? OCEAN_VOLUME : 0;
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
          mutePlayer(incoming);
          incoming.style.opacity = "0";
          outgoing.style.opacity = "1";
          outgoing.muted = !soundEnabledRef.current;
          outgoing.volume = soundEnabledRef.current ? OCEAN_VOLUME : 0;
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

    const handleAudioRequest = (event: Event) => {
      const enabled =
        (event as CustomEvent<OceanAudioDetail>).detail?.enabled === true;
      const players = videos().filter(
        (video): video is HTMLVideoElement => video !== null,
      );
      const active = videos()[activeIndexRef.current];

      soundEnabledRef.current = enabled;
      setSoundEnabled(enabled);

      if (!enabled) {
        animateAudio(
          players.map((video) => ({ video, volume: 0 })),
          320,
          () => players.forEach(mutePlayer),
        );
        return;
      }

      players.forEach((player) => {
        if (player !== active) mutePlayer(player);
      });

      if (active) {
        active.volume = 0;
        active.muted = false;
        if (!document.hidden && !reducedMotionRef.current) playQuietly(active);
        animateAudio([{ video: active, volume: OCEAN_VOLUME }], 680);
      }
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
    window.addEventListener(OCEAN_AUDIO_EVENT, handleAudioRequest);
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
      window.removeEventListener(OCEAN_AUDIO_EVENT, handleAudioRequest);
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
    const shouldBeAudible =
      soundEnabledRef.current && activeIndexRef.current === index;

    video.muted = !shouldBeAudible;
    video.volume = shouldBeAudible ? OCEAN_VOLUME : 0;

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
          muted={!soundEnabled}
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
