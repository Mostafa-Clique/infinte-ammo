import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { StoryScene } from './scenes/StoryScene';
import { ActScene } from './scenes/ActScene';
import { HudScene } from './scenes/HudScene';
import { WheelScene } from './scenes/WheelScene';
import { CineScene } from './scenes/CineScene';
import { PauseScene } from './scenes/PauseScene';
import { ChoiceScene } from './scenes/ChoiceScene';
import { ShopScene } from './scenes/ShopScene';
import { EndScene } from './scenes/EndScene';
import { bus } from './core/events';
import { run } from './core/RunState';
import { flow } from './core/flow';
import { installHeldKeys } from './core/heldKeys';
import { installTouchDetect, touch } from './core/touch';
import { installWatch } from './core/install';
import { audio, audioPrefs, wireAudio } from './audio/game';

installHeldKeys();
installTouchDetect();
installWatch();
run.wire();
wireAudio(bus);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 1280,
  height: 720,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 },
  audio: { noAudio: true }, // all sound is made in src/audio on its own context
  scene: [BootScene, TitleScene, StoryScene, ActScene, HudScene, WheelScene, ChoiceScene, CineScene, PauseScene, ShopScene, EndScene],
});

// Play-test handles.
(window as unknown as Record<string, unknown>).gun = { game, run, bus, flow, audio, audioPrefs };
(window as unknown as Record<string, unknown>).gunTouch = touch;

// Phones held in portrait: the page shows a "turn sideways" card and ActScene skips its updates.
window.addEventListener('blur', () => { touch.move = null; touch.aim = null; });

// Installable app: the offline cache only runs where the game is the top page on its own site
// (an installed copy or a direct link), never inside an embedding frame.
if ('serviceWorker' in navigator && window.top === window && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* not allowed here */ }); });
}

// F toggles fullscreen anywhere in the game (desktop). The page may refuse inside some viewers.
// M switches the music on and off anywhere.
window.addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) audioPrefs.toggle('music');
});
window.addEventListener('keydown', (e) => {
  if (e.key !== 'f' && e.key !== 'F') return;
  try { game.scale.toggleFullscreen(); } catch { /* refused */ }
});
