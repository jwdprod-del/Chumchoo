"use client";

import { useEffect, useRef } from "react";
import { useLocal } from "./use-local";

const clips = { tab: "onglet", confirm: "validation", heart: "coeur" } as const;
type Sound = keyof typeof clips;
const preferences = { music: false, effects: true };

export function useLifeAudio(active: boolean) {
  const { value, ready, save } = useLocal("chumchoo-life-audio-v1", preferences);
  const music = useRef<HTMLAudioElement>(null);
  const effects = useRef(new Map<Sound, HTMLAudioElement>());
  const current = useRef<HTMLAudioElement>(null);
  const resumeOnVisible = useRef(false);

  useEffect(() => {
    if (!active) return;
    const tracks = effects.current;
    for (const [sound, file] of Object.entries(clips)) {
      const track = new Audio("/audio/" + file + ".mp3");
      tracks.set(sound as Sound, track);
    }

    function handleVisibility() {
      const track = music.current;
      if (document.hidden) {
        resumeOnVisible.current = Boolean(track && !track.paused);
        track?.pause();
        current.current?.pause();
      } else if (resumeOnVisible.current) {
        resumeOnVisible.current = false;
        void track?.play().catch(() => undefined);
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      music.current?.pause();
      music.current = null;
      current.current?.pause();
      current.current = null;
      resumeOnVisible.current = false;
      tracks.clear();
    };
  }, [active]);

  function startMusic() {
    if (!active || document.hidden) return;
    if (!music.current) {
      music.current = new Audio("/audio/premier-soir.mp3");
      music.current.loop = true;
    }
    if (music.current.paused) void music.current.play().catch(() => undefined);
  }

  return {
    ready,
    music: value.music,
    effects: value.effects,
    onGameInteraction() {
      if (ready && value.music) startMusic();
    },
    setMusic(enabled: boolean) {
      save({ ...value, music: enabled });
      if (enabled) startMusic();
      else {
        resumeOnVisible.current = false;
        music.current?.pause();
      }
    },
    setEffects(enabled: boolean) {
      save({ ...value, effects: enabled });
      if (!enabled) current.current?.pause();
    },
    play(sound: Sound) {
      if (!active || !ready || !value.effects || document.hidden) return;
      const track = effects.current.get(sound);
      if (!track) return;
      current.current?.pause();
      current.current = track;
      track.currentTime = 0;
      void track.play().catch(() => undefined);
    },
  };
}
