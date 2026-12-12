import Phaser from 'phaser';
import { getLevelConfig, type LevelConfig } from '../characters/roster';
import { arcadeSound } from '../game/sound';

export type AttackKind = 'punch' | 'kick' | 'special';

export interface FightHudSnapshot {
  level: number;
  founderName: string;
  villainName: string;
  villainSubtitle: string;
  specialName: string;
  playerHp: number;
  playerMaxHp: number;
  villainHp: number;
  villainMaxHp: number;
  score: number;
  successfulHits: number;
  villainsDefeated: number;
  specialCooldownMs: number;
  specialCooldownTotalMs: number;
  comboCount: number;
}

export interface FightSceneCallbacks {
  onHudUpdate: (snapshot: FightHudSnapshot) => void;
  onLevelWon: (payload: { level: number; score: number; successfulHits: number; villainsDefeated: number }) => void;
  onGameLost: (payload: { level: number; score: number; successfulHits: number; villainsDefeated: number }) => void;
}

const ARENA_W = 860;
const ARENA_H = 440;
const PLAYER_BASE_X = 250;
const VILLAIN_BASE_X = 610;
const GROUND_Y = 348;

export class FightScene extends Phaser.Scene {
  private callbacks: FightSceneCallbacks;
  private levelConfig: LevelConfig;

  private currentLevel = 1;
  private totalScore = 0;
  private successfulHits = 0;
  private villainsDefeated = 0;

  private playerMaxHp = 100;
  private playerHp = 100;
  private villainHp = 110;
  private levelHitPointsEarned = 0;
  private comboCount = 0;

  private isPausedForTransition = false;
  private isFightEnded = false;
  private lastBasicAttackAt = 0;
  private lastSpecialAt = -10000;
  private readonly specialCooldownTotalMs = 4500;
  private enemyTimer?: Phaser.Time.TimerEvent;

  private playerRig!: Phaser.GameObjects.Container;
  private villainRig!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Graphics;
  private villainBody!: Phaser.GameObjects.Graphics;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private villainShadow!: Phaser.GameObjects.Ellipse;
  private telegraphBadge!: Phaser.GameObjects.Text;

  private keyJ?: Phaser.Input.Keyboard.Key;
  private keyK?: Phaser.Input.Keyboard.Key;
  private keyL?: Phaser.Input.Keyboard.Key;

  constructor(callbacks: FightSceneCallbacks, initialLevel = 1) {
    super({ key: 'FightScene' });
    this.callbacks = callbacks;
    this.currentLevel = initialLevel;
    this.levelConfig = getLevelConfig(initialLevel);
  }

  public create(): void {
    this.drawArenaStage();
    this.setupKeyboard();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isFightEnded || this.isPausedForTransition) return;
      if (pointer.x < ARENA_W * 0.48) {
        this.triggerPlayerAttack('punch');
      } else {
        this.triggerPlayerAttack('kick');
      }
    });
    this.startLevel(this.currentLevel, 0, 0, 0);
  }

  public update(): void {
    if (this.isFightEnded || this.isPausedForTransition) return;

    if (this.keyJ && Phaser.Input.Keyboard.JustDown(this.keyJ)) {
      this.triggerPlayerAttack('punch');
    } else if (this.keyK && Phaser.Input.Keyboard.JustDown(this.keyK)) {
      this.triggerPlayerAttack('kick');
    } else if (this.keyL && Phaser.Input.Keyboard.JustDown(this.keyL)) {
      this.triggerPlayerAttack('special');
    }

    // Smoothly push HUD special cooldown timer while on cooldown
    const remaining = this.getSpecialCooldownRemaining();
    if (remaining > 0) {
      this.emitHud();
    }
  }

  public startLevel(level: number, carryScore: number, carryHits: number, carryDefeated: number): void {
    this.currentLevel = level;
    this.levelConfig = getLevelConfig(level);
    this.totalScore = Math.min(10000, carryScore);
    this.successfulHits = carryHits;
    this.villainsDefeated = carryDefeated;

    this.playerMaxHp = 100;
    this.playerHp = 100;
    this.villainHp = this.levelConfig.villain.maxHp;
    this.levelHitPointsEarned = 0;
    this.comboCount = 0;
    this.isPausedForTransition = false;
    this.isFightEnded = false;
    this.lastSpecialAt = -10000;
    this.lastBasicAttackAt = 0;

    if (this.enemyTimer) {
      this.enemyTimer.remove(false);
    }

    this.buildFighters();
    this.emitHud();

    // Intro hype callout
    const introBanner = level === 5 ? 'ONE LAST JAM!' : 'KEEP JAMMING!';
    this.spawnFloatingCallout(ARENA_W / 2, 118, introBanner, true);

    this.scheduleNextEnemyMove();
  }

  public triggerPlayerAttack(kind: AttackKind): void {
    if (this.isFightEnded || this.isPausedForTransition) return;

    const now = this.time.now;
    if (kind === 'special') {
      if (this.getSpecialCooldownRemaining() > 0) return;
      this.lastSpecialAt = now;
    } else {
      const minGap = kind === 'punch' ? 290 : 480;
      if (now - this.lastBasicAttackAt < minGap) return;
      this.lastBasicAttackAt = now;
    }

    // Damage & visuals per attack type
    let dmg = 13;
    let lungeX = VILLAIN_BASE_X - 105;
    let shakePower = 0.005;

    if (kind === 'punch') {
      dmg = 12 + Math.floor(Math.random() * 4);
      arcadeSound.playPunch();
    } else if (kind === 'kick') {
      dmg = 21 + Math.floor(Math.random() * 5);
      lungeX = VILLAIN_BASE_X - 95;
      shakePower = 0.008;
      arcadeSound.playKick();
    } else {
      dmg = 38 + Math.floor(Math.random() * 6);
      lungeX = VILLAIN_BASE_X - 88;
      shakePower = 0.014;
      arcadeSound.playSpecial();
      this.spawnSpecialEffect(this.levelConfig.founder.visualVariant);
      this.spawnFloatingCallout(ARENA_W / 2, 95, 'JAM OVERLOAD!', true);
    }

    // Lunge player forward and snap back cleanly
    this.tweens.killTweensOf(this.playerRig);
    this.tweens.add({
      targets: this.playerRig,
      x: lungeX,
      scaleX: kind === 'kick' ? 1.07 : 1.04,
      duration: 95,
      ease: 'Cubic.easeOut',
      yoyo: true,
      onComplete: () => {
        if (this.playerRig && this.playerRig.scene) {
          this.playerRig.x = PLAYER_BASE_X;
          this.playerRig.scaleX = 1;
        }
      },
    });

    // Apply damage with strict level-budget cap (prevents button-spam farming)
    const prevHp = this.villainHp;
    this.villainHp = Math.max(0, this.villainHp - dmg);
    const actualDmgDealt = prevHp - this.villainHp;

    this.successfulHits += 1;
    this.comboCount += 1;

    const hitBudget = Math.floor(this.levelConfig.scoreBudget * 0.65);
    const earned = Math.round((actualDmgDealt / this.levelConfig.villain.maxHp) * hitBudget);
    const allowedAddition = Math.max(0, hitBudget - this.levelHitPointsEarned);
    const addedPoints = Math.min(earned, allowedAddition);
    this.levelHitPointsEarned += addedPoints;
    this.totalScore = Math.min(10000, this.totalScore + addedPoints);

    // Hit VFX + screen shake
    this.cameras.main.shake(kind === 'special' ? 180 : 90, shakePower);
    this.spawnHitSpark(VILLAIN_BASE_X - 18, GROUND_Y - 95, dmg, kind === 'special');

    // Villain knockback recoil
    this.tweens.killTweensOf(this.villainRig);
    this.tweens.add({
      targets: this.villainRig,
      x: VILLAIN_BASE_X + (kind === 'special' ? 36 : 18),
      angle: kind === 'special' ? 9 : 4,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.villainRig && this.villainRig.scene) {
          this.villainRig.x = VILLAIN_BASE_X;
          this.villainRig.angle = 0;
        }
      },
    });

    if (kind !== 'special' && this.comboCount % 3 === 0) {
      this.spawnFloatingCallout(PLAYER_BASE_X + 40, GROUND_Y - 175, 'NICE JAM!', false);
    }

    this.emitHud();

    if (this.villainHp <= 0) {
      this.handleLevelVictory();
    }
  }

  private handleLevelVictory(): void {
    this.isFightEnded = true;
    this.isPausedForTransition = true;
    if (this.enemyTimer) this.enemyTimer.remove(false);

    // Award remaining level budget scaled cleanly by remaining HP (100% if HP >= 85%)
    const remainingBudget = this.levelConfig.scoreBudget - this.levelHitPointsEarned;
    const hpRatio = this.playerHp / this.playerMaxHp;
    const efficiency = hpRatio >= 0.85 ? 1 : 0.68 + 0.32 * hpRatio;
    const koBonus = Math.min(remainingBudget, Math.round(remainingBudget * efficiency));
    this.totalScore = Math.min(10000, this.totalScore + koBonus);
    this.villainsDefeated += 1;

    arcadeSound.playVictory();
    this.spawnFloatingCallout(ARENA_W / 2, 115, "THAT'S A JAM!", true);

    // Villain KO drop animation
    this.tweens.add({
      targets: this.villainRig,
      y: GROUND_Y + 24,
      angle: 78,
      alpha: 0.35,
      duration: 380,
      ease: 'Cubic.easeIn',
    });

    this.emitHud();

    this.time.delayedCall(620, () => {
      this.callbacks.onLevelWon({
        level: this.currentLevel,
        score: this.totalScore,
        successfulHits: this.successfulHits,
        villainsDefeated: this.villainsDefeated,
      });
    });
  }

  private scheduleNextEnemyMove(): void {
    if (this.isFightEnded || this.isPausedForTransition) return;
    const [minMs, maxMs] = this.levelConfig.villain.attackIntervalMs;
    const delay = Phaser.Math.Between(minMs, maxMs);

    this.enemyTimer = this.time.delayedCall(delay, () => {
      if (this.isFightEnded || this.isPausedForTransition) return;

      // Show telegraph sign right before strike
      this.telegraphBadge.setVisible(true);
      this.telegraphBadge.setPosition(VILLAIN_BASE_X - 10, GROUND_Y - 175);

      this.time.delayedCall(260, () => {
        if (this.telegraphBadge && this.telegraphBadge.scene) {
          this.telegraphBadge.setVisible(false);
        }
        if (this.isFightEnded || this.isPausedForTransition) return;
        this.executeEnemyStrike();
      });
    });
  }

  private executeEnemyStrike(): void {
    const dmg = this.levelConfig.villain.attackDamage + Phaser.Math.Between(-1, 3);
    arcadeSound.playEnemyHit();

    this.tweens.killTweensOf(this.villainRig);
    this.tweens.add({
      targets: this.villainRig,
      x: PLAYER_BASE_X + 100,
      duration: 110,
      yoyo: true,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (this.villainRig && this.villainRig.scene) {
          this.villainRig.x = VILLAIN_BASE_X;
        }
      },
    });

    this.playerHp = Math.max(0, this.playerHp - dmg);
    this.comboCount = 0;

    this.cameras.main.shake(100, 0.007);
    this.spawnHitSpark(PLAYER_BASE_X + 16, GROUND_Y - 95, dmg, false);

    this.tweens.killTweensOf(this.playerRig);
    this.tweens.add({
      targets: this.playerRig,
      x: PLAYER_BASE_X - 20,
      angle: -5,
      duration: 95,
      yoyo: true,
      onComplete: () => {
        if (this.playerRig && this.playerRig.scene) {
          this.playerRig.x = PLAYER_BASE_X;
          this.playerRig.angle = 0;
        }
      },
    });

    this.emitHud();

    if (this.playerHp <= 0) {
      this.isFightEnded = true;
      this.isPausedForTransition = true;
      if (this.enemyTimer) this.enemyTimer.remove(false);
      arcadeSound.playDefeat();

      this.tweens.add({
        targets: this.playerRig,
        y: GROUND_Y + 24,
        angle: -80,
        alpha: 0.35,
        duration: 400,
        ease: 'Cubic.easeIn',
      });

      this.time.delayedCall(650, () => {
        this.callbacks.onGameLost({
          level: this.currentLevel,
          score: this.totalScore,
          successfulHits: this.successfulHits,
          villainsDefeated: this.villainsDefeated,
        });
      });
      return;
    }

    this.scheduleNextEnemyMove();
  }

  private getSpecialCooldownRemaining(): number {
    const elapsed = this.time.now - this.lastSpecialAt;
    return Math.max(0, this.specialCooldownTotalMs - elapsed);
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      level: this.currentLevel,
      founderName: this.levelConfig.founder.name,
      villainName: this.levelConfig.villain.name,
      villainSubtitle: this.levelConfig.villain.subtitle,
      specialName: this.levelConfig.founder.specialName,
      playerHp: this.playerHp,
      playerMaxHp: this.playerMaxHp,
      villainHp: this.villainHp,
      villainMaxHp: this.levelConfig.villain.maxHp,
      score: this.totalScore,
      successfulHits: this.successfulHits,
      villainsDefeated: this.villainsDefeated,
      specialCooldownMs: this.getSpecialCooldownRemaining(),
      specialCooldownTotalMs: this.specialCooldownTotalMs,
      comboCount: this.comboCount,
    });
  }

  private setupKeyboard(): void {
    if (!this.input.keyboard) return;
    this.keyJ = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
  }

  private drawArenaStage(): void {
    const bg = this.add.graphics();
    // Pure black sky + minimalist monochrome skyline
    bg.fillStyle(0x050505, 1);
    bg.fillRect(0, 0, ARENA_W, ARENA_H);

    // Subtle monochrome city/server silhouettes
    bg.fillStyle(0x141414, 1);
    const pillars = [
      [35, 190, 52, 160],
      [98, 140, 44, 210],
      [158, 210, 62, 140],
      [280, 170, 48, 180],
      [365, 125, 72, 225],
      [485, 165, 58, 185],
      [585, 130, 52, 220],
      [675, 180, 64, 170],
      [765, 145, 56, 205],
    ];
    pillars.forEach(([x, y, w, h]) => bg.fillRect(x, y, w, h));

    // Spotlight cones
    bg.fillStyle(0xffffff, 0.04);
    bg.fillTriangle(250, 0, 110, GROUND_Y, 390, GROUND_Y);
    bg.fillTriangle(610, 0, 470, GROUND_Y, 750, GROUND_Y);

    // Arena floor with perspective grid lines
    bg.fillStyle(0x111111, 1);
    bg.fillRect(0, GROUND_Y, ARENA_W, ARENA_H - GROUND_Y);
    bg.lineStyle(2, 0xffffff, 0.75);
    bg.lineBetween(0, GROUND_Y, ARENA_W, GROUND_Y);

    bg.lineStyle(1, 0xffffff, 0.14);
    for (let x = 30; x <= ARENA_W; x += 60) {
      bg.lineBetween(x, GROUND_Y, x + (x - ARENA_W / 2) * 0.35, ARENA_H);
    }
    bg.lineBetween(0, GROUND_Y + 32, ARENA_W, GROUND_Y + 32);
    bg.lineBetween(0, GROUND_Y + 70, ARENA_W, GROUND_Y + 70);

    // Telegraph exclamation badge
    this.telegraphBadge = this.add
      .text(VILLAIN_BASE_X, GROUND_Y - 175, '!', {
        fontFamily: 'Sofia Sans Extra Condensed, Impact, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#000000',
        backgroundColor: '#ffffff',
        padding: { x: 10, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(30);
  }

  private buildFighters(): void {
    if (this.playerRig) this.playerRig.destroy();
    if (this.villainRig) this.villainRig.destroy();
    if (this.playerShadow) this.playerShadow.destroy();
    if (this.villainShadow) this.villainShadow.destroy();

    this.playerShadow = this.add.ellipse(PLAYER_BASE_X, GROUND_Y + 8, 92, 20, 0xffffff, 0.16);
    this.villainShadow = this.add.ellipse(VILLAIN_BASE_X, GROUND_Y + 8, 102, 22, 0xffffff, 0.16);

    this.playerRig = this.add.container(PLAYER_BASE_X, GROUND_Y);
    this.playerBody = this.add.graphics();
    this.drawFounderSprite(this.playerBody, this.levelConfig.founder.visualVariant);
    this.playerRig.add(this.playerBody);

    this.villainRig = this.add.container(VILLAIN_BASE_X, GROUND_Y);
    this.villainBody = this.add.graphics();
    this.drawVillainSprite(this.villainBody, this.levelConfig.villain.visualVariant);
    this.villainRig.add(this.villainBody);

    // Idle arcade bobbing
    this.tweens.add({
      targets: this.playerRig,
      y: GROUND_Y - 5,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: this.villainRig,
      y: GROUND_Y - 6,
      duration: 460,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawFounderSprite(g: Phaser.GameObjects.Graphics, variant: LevelConfig['founder']['visualVariant']): void {
    g.clear();
    // Legs / boots (origin 0,0 is ground feet)
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(-24, -52, 16, 52, 5);
    g.fillRoundedRect(8, -52, 16, 52, 5);
    g.fillStyle(0x111111, 1);
    g.fillRoundedRect(-26, -14, 22, 14, 4);
    g.fillRoundedRect(6, -14, 24, 14, 4);

    // Torso (outfit per founder)
    const torsoFill = variant === 'huang' || variant === 'musk' ? 0x181818 : 0xffffff;
    const torsoStroke = variant === 'huang' || variant === 'musk' ? 0xffffff : 0x000000;
    g.fillStyle(torsoFill, 1);
    g.lineStyle(3, torsoStroke, 1);
    g.fillRoundedRect(-30, -110, 60, 62, 10);
    g.strokeRoundedRect(-30, -110, 60, 62, 10);

    // Outfit signature detail
    if (variant === 'zuck') {
      g.lineStyle(2.5, 0x000000, 1);
      g.lineBetween(0, -108, 0, -52);
    } else if (variant === 'bezos') {
      g.lineStyle(3, 0x000000, 1);
      g.lineBetween(-14, -90, 16, -72);
    } else if (variant === 'ambani') {
      g.fillStyle(0x000000, 1);
      g.fillRect(-10, -108, 20, 48);
    } else if (variant === 'huang') {
      g.lineStyle(2, 0xffffff, 1);
      g.lineBetween(-14, -106, 0, -82);
      g.lineBetween(14, -106, 0, -82);
    } else {
      g.lineStyle(2.5, 0xffffff, 1);
      g.strokeTriangle(-10, -92, 10, -92, 0, -72);
    }

    // Boxing fists forward
    g.fillStyle(0xffffff, 1);
    g.lineStyle(3, 0x000000, 1);
    g.fillCircle(34, -84, 13);
    g.strokeCircle(34, -84, 13);
    g.fillCircle(20, -68, 11);
    g.strokeCircle(20, -68, 11);

    // Head
    g.fillStyle(0xffffff, 1);
    g.lineStyle(3.5, 0x000000, 1);
    g.fillCircle(0, -135, 25);
    g.strokeCircle(0, -135, 25);

    // Hair / bald / glasses
    if (variant === 'bezos') {
      g.lineStyle(2, 0x000000, 1);
      g.lineBetween(-10, -152, 4, -155);
    } else {
      g.fillStyle(0x111111, 1);
      g.fillRoundedRect(-24, -162, 48, 18, 8);
    }
    if (variant === 'ambani' || variant === 'huang') {
      g.lineStyle(2.5, 0x000000, 1);
      g.strokeRect(2, -141, 16, 10);
      g.strokeRect(-14, -141, 13, 10);
    } else {
      g.fillStyle(0x000000, 1);
      g.fillCircle(10, -136, 3.2);
      g.fillCircle(-3, -136, 3.2);
    }
    // Determined mouth
    g.lineStyle(2.5, 0x000000, 1);
    g.lineBetween(-4, -123, 12, -125);
  }

  private drawVillainSprite(g: Phaser.GameObjects.Graphics, variant: LevelConfig['villain']['visualVariant']): void {
    g.clear();
    // Legs
    g.fillStyle(0x171717, 1);
    g.lineStyle(3, 0xffffff, 1);
    g.fillRoundedRect(-26, -54, 18, 54, 4);
    g.strokeRoundedRect(-26, -54, 18, 54, 4);
    g.fillRoundedRect(8, -54, 18, 54, 4);
    g.strokeRoundedRect(8, -54, 18, 54, 4);

    // Villain body silhouette (larger & spiky/armored per level)
    g.fillStyle(0x111111, 1);
    g.lineStyle(3.5, 0xffffff, 1);
    if (variant === 'supply' || variant === 'doom') {
      g.fillRoundedRect(-38, -124, 76, 74, 8);
      g.strokeRoundedRect(-38, -124, 76, 74, 8);
    } else {
      g.fillRoundedRect(-32, -116, 64, 66, 12);
      g.strokeRoundedRect(-32, -116, 64, 66, 12);
    }

    // Menacing emblem on chest
    g.lineStyle(2.5, 0xffffff, 1);
    if (variant === 'attention') {
      g.strokeCircle(0, -86, 14);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(0, -86, 5);
    } else if (variant === 'supply') {
      g.strokeRect(-16, -100, 32, 26);
      g.lineBetween(-16, -87, 16, -87);
    } else if (variant === 'market') {
      g.lineBetween(-18, -75, -4, -92);
      g.lineBetween(-4, -92, 6, -82);
      g.lineBetween(6, -82, 18, -100);
    } else if (variant === 'glitch') {
      g.strokeRect(-18, -102, 14, 14);
      g.strokeRect(2, -88, 16, 16);
    } else {
      g.strokeCircle(0, -88, 18);
      g.strokeTriangle(-10, -82, 10, -82, 0, -102);
    }

    // Villain claws/fists facing left
    g.fillStyle(0x111111, 1);
    g.lineStyle(3, 0xffffff, 1);
    g.fillCircle(-38, -88, 14);
    g.strokeCircle(-38, -88, 14);
    g.fillCircle(-24, -68, 12);
    g.strokeCircle(-24, -68, 12);

    // Head / Helmet
    g.fillStyle(0x111111, 1);
    g.lineStyle(3.5, 0xffffff, 1);
    g.fillRoundedRect(-25, -166, 50, 44, 10);
    g.strokeRoundedRect(-25, -166, 50, 44, 10);

    // Glowing white visor eyes
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(-18, -148, -4, -144, -16, -139);
    g.fillTriangle(16, -148, 2, -144, 14, -139);

    // Horns/Antenna on higher bosses
    if (variant === 'glitch' || variant === 'doom' || variant === 'market') {
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(-20, -166, -10, -166, -24, -184);
      g.fillTriangle(20, -166, 10, -166, 24, -184);
    }
  }

  private spawnHitSpark(x: number, y: number, dmg: number, isSpecial: boolean): void {
    const burst = this.add.graphics().setDepth(25);
    burst.lineStyle(isSpecial ? 4 : 2.5, 0xffffff, 1);
    const rays = isSpecial ? 10 : 6;
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays;
      const r1 = 10;
      const r2 = isSpecial ? 46 : 28;
      burst.lineBetween(
        x + Math.cos(ang) * r1,
        y + Math.sin(ang) * r1,
        x + Math.cos(ang) * r2,
        y + Math.sin(ang) * r2,
      );
    }

    const dmgLabel = this.add
      .text(x, y - 20, `-${dmg}`, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: isSpecial ? '28px' : '20px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(26);

    this.tweens.add({
      targets: burst,
      scale: 1.5,
      alpha: 0,
      duration: 210,
      onComplete: () => burst.destroy(),
    });

    this.tweens.add({
      targets: dmgLabel,
      y: y - 62,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => dmgLabel.destroy(),
    });
  }

  private spawnSpecialEffect(variant: LevelConfig['founder']['visualVariant']): void {
    const fx = this.add.graphics().setDepth(20);
    if (variant === 'zuck') {
      // Expanding VR shockwave rings
      fx.lineStyle(5, 0xffffff, 1);
      fx.strokeCircle(PLAYER_BASE_X + 60, GROUND_Y - 95, 24);
      this.tweens.add({
        targets: fx,
        scaleX: 4.5,
        scaleY: 2.2,
        alpha: 0,
        duration: 380,
        onComplete: () => fx.destroy(),
      });
    } else if (variant === 'bezos') {
      // Prime Crate Orbital Drop
      fx.fillStyle(0xffffff, 1);
      fx.lineStyle(4, 0x000000, 1);
      fx.fillRect(VILLAIN_BASE_X - 38, -80, 76, 76);
      fx.strokeRect(VILLAIN_BASE_X - 38, -80, 76, 76);
      this.tweens.add({
        targets: fx,
        y: GROUND_Y - 2,
        duration: 240,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.tweens.add({
            targets: fx,
            alpha: 0,
            duration: 180,
            onComplete: () => fx.destroy(),
          });
        },
      });
    } else if (variant === 'ambani') {
      // 5G Lightning Arc across screen
      fx.lineStyle(6, 0xffffff, 1);
      fx.beginPath();
      fx.moveTo(PLAYER_BASE_X + 30, GROUND_Y - 105);
      fx.lineTo(380, GROUND_Y - 165);
      fx.lineTo(445, GROUND_Y - 75);
      fx.lineTo(525, GROUND_Y - 145);
      fx.lineTo(VILLAIN_BASE_X, GROUND_Y - 95);
      fx.strokePath();
      this.tweens.add({
        targets: fx,
        alpha: 0,
        duration: 340,
        onComplete: () => fx.destroy(),
      });
    } else if (variant === 'huang') {
      // Tensor Slash diagonal blades
      fx.lineStyle(6, 0xffffff, 1);
      for (let i = -2; i <= 2; i++) {
        fx.lineBetween(VILLAIN_BASE_X - 70, GROUND_Y - 160 + i * 18, VILLAIN_BASE_X + 70, GROUND_Y - 40 + i * 18);
      }
      this.tweens.add({
        targets: fx,
        alpha: 0,
        scale: 1.18,
        duration: 320,
        onComplete: () => fx.destroy(),
      });
    } else {
      // Starship Ignition plasma pillar
      fx.fillStyle(0xffffff, 0.92);
      fx.fillRect(VILLAIN_BASE_X - 36, 0, 72, GROUND_Y);
      this.tweens.add({
        targets: fx,
        alpha: 0,
        scaleX: 1.8,
        duration: 380,
        onComplete: () => fx.destroy(),
      });
    }
  }

  private spawnFloatingCallout(x: number, y: number, text: string, large: boolean): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Sofia Sans Extra Condensed, Impact, sans-serif',
        fontSize: large ? '46px' : '30px',
        fontStyle: 'bold',
        color: '#000000',
        backgroundColor: '#ffffff',
        padding: { x: 14, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(35)
      .setScale(0.7);

    this.tweens.add({
      targets: label,
      scale: 1,
      y: y - 24,
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: label,
          alpha: 0,
          y: y - 50,
          delay: large ? 480 : 250,
          duration: 280,
          onComplete: () => label.destroy(),
        });
      },
    });
  }
}
