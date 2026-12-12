import Phaser from 'phaser';
import { FightScene, type AttackKind, type FightSceneCallbacks } from '../scenes/FightScene';

export interface JamGameController {
  attack: (kind: AttackKind) => void;
  startLevel: (level: number, score: number, hits: number, defeated: number) => void;
  destroy: () => void;
}

export function createJamGame(
  parent: HTMLElement,
  initialLevel: number,
  callbacks: FightSceneCallbacks,
): JamGameController {
  const fightScene = new FightScene(callbacks, initialLevel);

  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    width: 860,
    height: 440,
    backgroundColor: '#050505',
    input: {
      activePointers: 3,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [fightScene],
  });

  return {
    attack: (kind: AttackKind) => fightScene.triggerPlayerAttack(kind),
    startLevel: (level: number, score: number, hits: number, defeated: number) => {
      fightScene.startLevel(level, score, hits, defeated);
    },
    destroy: () => {
      game.destroy(true);
    },
  };
}
