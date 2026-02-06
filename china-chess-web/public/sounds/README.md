# Sound Files Placeholder

This directory should contain the following audio files for the Chinese Chess AI game:

## Required Sound Files

| File Name | Description |
|-----------|-------------|
| `move.mp3` | Regular piece movement sound |
| `capture.mp3` | Piece capture/collision sound |
| `check.mp3` | Check warning sound |
| `game-start.mp3` | Game start sound |
| `game-end.mp3` | Game over sound |
| `illegal.mp3` | Invalid move sound |
| `ai-thinking.mp3` | AI is thinking (optional ambient) |
| `victory.mp3` | Victory celebration |
| `defeat.mp3` | Defeat/sorry sound |

## Audio Specifications

- **Format**: MP3 or WAV
- **Sample Rate**: 44.1 kHz
- **Bitrate**: 128-192 kbps
- **Duration**: 0.2-1.0 seconds for most sounds
- **Volume**: Normalized to -3 dB

## Free Sound Resources

- Freesound.org - Search "chess" or "wood tap"
- Pixabay.com - Royalty-free sounds
- Kenney.nl - Game assets including sounds

## Implementation Note

The `useSound` hook in `src/hooks/useSound.ts` loads sounds from this directory.
If sounds are missing, the hook will gracefully handle the error without breaking the game.
