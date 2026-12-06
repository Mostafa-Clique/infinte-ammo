import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { StoryScene } from './scenes/StoryScene';
import { ActScene } from './scenes/ActScene';
import { HudScene } from './scenes/HudScene';
import { WheelScene } from './scenes/WheelScene';
import { ChoiceScene } from './scenes/ChoiceScene';
import { ShopScene } from './scenes/ShopScene';
import { EndScene } from './scenes/EndScene';
import { bus } from './core/events';
import { run } from './core/RunState';
import { flow } from './core/flow';
import { installHeldKeys } from './core/heldKeys';
import { installTouchDetect, touch } from './core/touch';

installHeldKeys();
installTouchDetect();
run.wire();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 1280,
  height: 720,
  backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 4 },
  scene: [BootScene, TitleScene, StoryScene, ActScene, HudScene, WheelScene, ChoiceScene, ShopScene, EndScene],
});

// Play-test handles.
(window as unknown as Record<string, unknown>).gun = { game, run, bus, flow };
(window as unknown as Record<string, unknown>).gunTouch = touch;

// Phones held in portrait: the page shows a "turn sideways" card and ActScene skips its updates.
window.addEventListener('blur', () => { touch.move = null; touch.aim = null; });
