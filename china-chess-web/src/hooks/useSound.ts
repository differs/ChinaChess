import { useCallback } from 'react';

type SoundType = 'move' | 'capture' | 'check' | 'gameOver' | 'click' | 'illegal';

interface SoundConfig {
  volume: number;
  enabled: boolean;
}

class SoundManager {
  private sounds: Map<string, HTMLAudioElement> = new Map();
  private config: SoundConfig = {
    volume: 0.5,
    enabled: true,
  };

  constructor() {
    this.preloadSounds();
  }

  private preloadSounds() {
    const sounds: SoundType[] = ['move', 'capture', 'check', 'gameOver', 'click', 'illegal'];
    sounds.forEach((type) => {
      const audio = new Audio(`/sounds/${type}.mp3`);
      audio.volume = this.config.volume;
      this.sounds.set(type, audio);
    });
  }

  play(type: SoundType) {
    if (!this.config.enabled) return;

    const audio = this.sounds.get(type);
    if (audio) {
      audio.currentTime = 0;
      audio.volume = this.config.volume;
      audio.play().catch(() => {});
    }
  }

  playMove() {
    this.play('move');
  }

  playCapture() {
    this.play('capture');
  }

  playCheck() {
    this.play('check');
  }

  playGameOver() {
    this.play('gameOver');
  }

  playClick() {
    this.play('click');
  }

  playIllegal() {
    this.play('illegal');
  }

  setVolume(volume: number) {
    this.config.volume = Math.max(0, Math.min(1, volume));
    this.sounds.forEach((audio) => {
      audio.volume = this.config.volume;
    });
  }

  getVolume(): number {
    return this.config.volume;
  }

  setEnabled(enabled: boolean) {
    this.config.enabled = enabled;
  }

  isEnabled(): boolean {
    return this.config.enabled;
  }
}

export const soundManager = new SoundManager();

export function useSound() {
  const playMove = useCallback(() => soundManager.playMove(), []);
  const playCapture = useCallback(() => soundManager.playCapture(), []);
  const playCheck = useCallback(() => soundManager.playCheck(), []);
  const playGameOver = useCallback(() => soundManager.playGameOver(), []);
  const playClick = useCallback(() => soundManager.playClick(), []);
  const playIllegal = useCallback(() => soundManager.playIllegal(), []);
  const setVolume = useCallback((volume: number) => soundManager.setVolume(volume), []);
  const isEnabled = useCallback(() => soundManager.isEnabled(), []);

  return {
    playMove,
    playCapture,
    playCheck,
    playGameOver,
    playClick,
    playIllegal,
    setVolume,
    isEnabled,
  };
}

export function playSoundForMove(isCapture: boolean, isCheck: boolean, isCheckmate: boolean) {
  if (isCheckmate) {
    soundManager.playGameOver();
  } else if (isCheck) {
    soundManager.playCheck();
  } else if (isCapture) {
    soundManager.playCapture();
  } else {
    soundManager.playMove();
  }
}
