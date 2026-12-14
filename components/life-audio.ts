"use client";

import { useEffect, useRef } from "react";
import { useLocal } from "./use-local";

const tones = {
  tab: [[0, .105, 76, .073]],
  confirm: [[0, .14, 67, .079], [.075, .25, 72, .089]],
  message: [[0, .13, 79, .062], [.1, .2, 84, .047]],
  heart: [[0, .28, 72, .072], [.09, .29, 76, .065], [.19, .36, 79, .058],
    [.31, .49, 84, .047], [.46, .42, 88, .028]],
} as const;
type Sound = keyof typeof tones;
const soundtracks = { daily: "/audio/premier-soir.mp3", mystery: "/audio/contact-mystere.mp3?v=2" };
type MusicTheme = keyof typeof soundtracks;
const preferences = { music: true, effects: true };

export function useLifeAudio(active: boolean) {
  const { value, ready, save } = useLocal("chumchoo-life-audio-v1", preferences);
  const music = useRef<HTMLAudioElement>(null);
  const theme = useRef<MusicTheme>("daily");
  const loadedTheme = useRef<MusicTheme>(null);
  const positions = useRef({ daily: 0, mystery: 0 });
  const context = useRef<AudioContext>(null);
  const effect = useRef<GainNode>(null);
  const resumeOnVisible = useRef(false);

  function startMusic() {
    if (document.hidden) return;
    const track = music.current ?? (music.current = new Audio());
    if (loadedTheme.current !== theme.current) {
      if (loadedTheme.current) positions.current[loadedTheme.current] = track.currentTime;
      track.pause();
      loadedTheme.current = theme.current;
      track.src = soundtracks[theme.current];
      track.loop = true;
      track.currentTime = positions.current[theme.current];
    }
    if (track.paused) void track.play().catch(() => undefined);
  }

  useEffect(() => {
    if (active && ready && value.music) startMusic();
  }, [active, ready, value.music]);

  useEffect(() => {
    function handleVisibility() {
      const track = music.current;
      if (document.hidden) {
        resumeOnVisible.current = Boolean(track && !track.paused);
        track?.pause();
        effect.current?.disconnect();
        effect.current = null;
      } else if (resumeOnVisible.current) {
        resumeOnVisible.current = false;
        startMusic();
      }
    }

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      music.current?.pause();
      music.current = null;
      loadedTheme.current = null;
      effect.current?.disconnect();
      effect.current = null;
      void context.current?.close().catch(() => undefined);
      context.current = null;
      resumeOnVisible.current = false;
    };
  }, []);

  function unlockEffects() {
    if (!window.AudioContext) return;
    try {
      const player = context.current ?? (context.current = new AudioContext({ latencyHint: "interactive" }));
      if (player.state !== "running") void player.resume().catch(() => undefined);
      return player;
    } catch {
      return undefined;
    }
  }

  return {
    ready, music: value.music, effects: value.effects,
    onGameInteraction(starting = false) {
      if (!ready || (!active && !starting) || document.hidden) return;
      if (value.music) startMusic();
      if (value.effects) unlockEffects();
    },
    setMusicTheme(next: MusicTheme) {
      theme.current = next;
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
      if (enabled) unlockEffects();
      else {
        effect.current?.disconnect();
        effect.current = null;
      }
    },
    play(sound: Sound) {
      if (!active || !ready || !value.effects || document.hidden) return;
      const player = unlockEffects();
      if (!player) return;
      effect.current?.disconnect();
      const output = player.createGain();
      effect.current = output;
      output.connect(player.destination);
      const now = player.currentTime;
      for (const [offset, duration, pitch, volume] of tones[sound]) {
        const oscillator = player.createOscillator();
        const envelope = player.createGain();
        const start = now + offset;
        oscillator.type = sound === "heart" ? "sine" : "triangle";
        oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(volume, start + .008);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
        oscillator.connect(envelope).connect(output);
        oscillator.start(start);
        oscillator.stop(start + duration);
      }
    },
  };
}
