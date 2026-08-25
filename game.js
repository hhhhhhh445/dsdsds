/**
 * ===================================================================
 *  영원의 크리스탈 (Crystal Odyssey: Pixel Fantasy Quest)
 *  순수 HTML5 Canvas & Web Audio API 기반 2D 픽셀 플랫폼 액션 게임
 * ===================================================================
 */

// ==========================================
// 1. 오디오 신디사이저 엔진 (Web Audio API)
// ==========================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.currentBgmTrack = 'stage1';
    this.masterGain = null;
  }

  initContext() {
    if (!this.ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          this.ctx = new AudioContext();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        }
      } catch (e) {}
    }
  }

  ensureContext() {
    if (!this.ctx) this.initContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBGM();
    } else {
      this.startBGM(this.currentBgmTrack);
    }
    return this.enabled;
  }

  playTone(freq, type = 'square', duration = 0.1, gainVal = 0.2, freqEnd = null) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), this.ctx.currentTime + duration);
      }

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }

  playNoise(duration = 0.15, gainVal = 0.15) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      whiteNoise.start();
    } catch (e) {}
  }

  jump() {
    this.playTone(220, 'square', 0.12, 0.18, 480);
  }

  doubleJump() {
    this.playTone(340, 'triangle', 0.1, 0.18, 620);
    setTimeout(() => this.playTone(480, 'square', 0.1, 0.18, 760), 40);
  }

  wallJump() {
    this.playTone(300, 'square', 0.1, 0.2, 540);
  }

  dash() {
    this.playNoise(0.18, 0.25);
    this.playTone(400, 'sawtooth', 0.15, 0.15, 150);
  }

  coin() {
    this.playTone(987.77, 'sine', 0.08, 0.22);
    setTimeout(() => this.playTone(1318.51, 'sine', 0.14, 0.22), 60);
  }

  gem() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.1, 0.25), idx * 45);
    });
  }

  spring() {
    this.playTone(200, 'sine', 0.25, 0.3, 700);
  }

  stomp() {
    this.playTone(280, 'triangle', 0.08, 0.28, 90);
    this.playNoise(0.08, 0.2);
  }

  checkpoint() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => setTimeout(() => this.playTone(f, 'sine', 0.15, 0.25), i * 70));
  }

  hurt() {
    this.playTone(180, 'sawtooth', 0.18, 0.35, 60);
    this.playNoise(0.15, 0.3);
  }

  levelClear() {
    const victoryNotes = [
      { f: 523.25, d: 0.12 }, { f: 659.25, d: 0.12 }, { f: 783.99, d: 0.12 },
      { f: 1046.50, d: 0.2 }, { f: 783.99, d: 0.1 }, { f: 1046.50, d: 0.4 }
    ];
    let time = 0;
    victoryNotes.forEach((n) => {
      setTimeout(() => this.playTone(n.f, 'triangle', n.d, 0.3), time);
      time += n.d * 1000 + 30;
    });
  }

  gameOver() {
    const sadNotes = [392, 349.23, 311.13, 261.63];
    sadNotes.forEach((f, i) => setTimeout(() => this.playTone(f, 'sawtooth', 0.25, 0.25, f * 0.95), i * 220));
  }

  startBGM(trackName = 'stage1') {
    if (!this.enabled) return;
    this.stopBGM();
    this.currentBgmTrack = trackName;
    this.bgmStep = 0;

    const tempoMs = trackName === 'stage3' ? 120 : (trackName === 'stage2' ? 140 : 155);

    const melodies = {
      stage1: [
        329.63, 329.63, 0, 329.63, 0, 261.63, 329.63, 0,
        392.00, 0, 0, 0, 196.00, 0, 0, 0,
        261.63, 0, 0, 196.00, 0, 0, 164.81, 0,
        220.00, 0, 246.94, 0, 233.08, 220.00, 0, 196.00
      ],
      stage2: [
        220.00, 261.63, 293.66, 329.63, 293.66, 261.63, 220.00, 196.00,
        220.00, 261.63, 329.63, 392.00, 349.23, 329.63, 293.66, 261.63,
        174.61, 220.00, 261.63, 293.66, 261.63, 220.00, 174.61, 196.00,
        220.00, 293.66, 329.63, 440.00, 392.00, 329.63, 293.66, 220.00
      ],
      stage3: [
        164.81, 196.00, 220.00, 164.81, 246.94, 220.00, 196.00, 164.81,
        329.63, 293.66, 261.63, 246.94, 220.00, 196.00, 220.00, 246.94,
        164.81, 0, 164.81, 196.00, 220.00, 0, 246.94, 329.63,
        293.66, 261.63, 246.94, 220.00, 196.00, 174.61, 164.81, 0
      ]
    };

    const track = melodies[trackName] || melodies.stage1;

    this.bgmTimer = setInterval(() => {
      if (!this.enabled) return;
      const note = track[this.bgmStep % track.length];
      if (note > 0) {
        this.playTone(note, 'triangle', 0.12, 0.08);
        if (this.bgmStep % 2 === 0) {
          this.playTone(note / 2, 'square', 0.1, 0.05);
        }
      }
      if (this.bgmStep % 4 === 2) {
        this.playNoise(0.04, 0.04);
      }
      this.bgmStep++;
    }, tempoMs);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

// ==========================================
// 2. 파티클 시스템 & 시각 효과
// ==========================================
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
  }

  emit(x, y, color, count = 5, speed = 2, size = 3, life = 30, gravity = 0.1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (Math.random() * 0.7 + 0.3) * speed;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (gravity > 0 ? 1 : 0),
        color: color,
        size: size * (Math.random() * 0.5 + 0.75),
        alpha: 1,
        life: life,
        maxLife: life,
        gravity: gravity
      });
    }
  }

  emitDust(x, y, dir = 0) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + (Math.random() * 6 - 3),
        y: y - 2,
        vx: -dir * (Math.random() * 1.5 + 0.5) + (Math.random() * 0.6 - 0.3),
        vy: -(Math.random() * 1 + 0.2),
        color: '#c4b596',
        size: Math.random() * 3 + 2,
        alpha: 0.8,
        life: 18,
        maxLife: 18,
        gravity: 0.04
      });
    }
  }

  emitDashGhost(x, y, facing, frame) {
    this.particles.push({
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      isGhost: true,
      facing: facing,
      frame: frame,
      color: '#00f0ff',
      alpha: 0.6,
      life: 14,
      maxLife: 14,
      gravity: 0
    });
  }

  addFloatingText(text, x, y, color = '#ffb830', size = 10) {
    this.floatingTexts.push({
      text: text,
      x: x,
      y: y,
      vy: -1.2,
      color: color,
      alpha: 1,
      size: size,
      life: 45
    });
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.life--;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y += t.vy;
      t.life--;
      t.alpha = Math.max(0, t.life / 45);
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  draw(ctx, cameraX, cameraY) {
    ctx.save();
    for (const p of this.particles) {
      const rx = Math.round(p.x - cameraX);
      const ry = Math.round(p.y - cameraY);

      if (p.isGhost) {
        ctx.globalAlpha = p.alpha * 0.5;
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(rx, ry, 22, 28);
      } else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, p.size, p.size);
      }
    }

    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (const t of this.floatingTexts) {
      ctx.globalAlpha = t.alpha;
      ctx.fillStyle = '#000';
      ctx.fillText(t.text, Math.round(t.x - cameraX) + 1, Math.round(t.y - cameraY) + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x - cameraX), Math.round(t.y - cameraY));
    }
    ctx.restore();
  }

  clear() {
    this.particles = [];
    this.floatingTexts = [];
  }
}

// ==========================================
// 3. 플레이어 캐릭터 클래스
// ==========================================
class Player {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.width = 22;
    this.height = 28;
    this.vx = 0;
    this.vy = 0;

    this.speed = 3.6;
    this.accel = 0.55;
    this.friction = 0.78;
    this.gravity = 0.46;
    this.maxFallSpeed = 9.5;
    this.jumpForce = -8.8;

    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.doubleJumpAvailable = true;
    this.isTouchingWall = 0;
    this.isWallSliding = false;
    this.isCrouching = false;

    this.isDashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashSpeed = 8.5;
    this.dashDuration = 10;

    this.facing = 1;
    this.animFrame = 0;
    this.animTimer = 0;
    this.state = 'idle';

    this.maxHp = 3;
    this.hp = 3;
    this.invulnerableTimer = 0;
    this.isDead = false;
  }

  reset(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.isDead = false;
    this.invulnerableTimer = 60;
    this.isDashing = false;
    this.dashCooldown = 0;
  }

  takeDamage(amount, sound, particles, camera) {
    if (this.invulnerableTimer > 0 || this.isDead) return false;
    this.hp -= amount;
    this.invulnerableTimer = 75;
    this.vy = -5.5;
    this.vx = -this.facing * 3;
    camera.shake(8, 15);
    particles.emit(this.x + this.width / 2, this.y + this.height / 2, '#ff2a6d', 14, 3.5, 4, 30);
    sound.hurt();

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
      particles.emit(this.x + this.width / 2, this.y + this.height / 2, '#00f0ff', 25, 4.5, 4, 45);
      sound.gameOver();
    }
    return true;
  }

  update(input, level, sound, particles, camera) {
    if (this.isDead) return;

    if (this.invulnerableTimer > 0) this.invulnerableTimer--;
    if (this.dashCooldown > 0) this.dashCooldown--;

    if (input.dash && this.dashCooldown <= 0 && !this.isDashing) {
      this.isDashing = true;
      this.dashTimer = this.dashDuration;
      this.dashCooldown = 40;
      this.vy = 0;
      this.vx = this.facing * this.dashSpeed;
      sound.dash();
      camera.shake(3, 8);
      particles.emit(this.x + this.width / 2, this.y + this.height / 2, '#00f0ff', 8, 2, 3, 20);
    }

    if (this.isDashing) {
      this.dashTimer--;
      this.vy = 0;
      this.vx = this.facing * this.dashSpeed;
      if (this.dashTimer % 2 === 0) {
        particles.emitDashGhost(this.x, this.y, this.facing, this.animFrame);
      }
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.vx *= 0.5;
      }
    } else {
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;

      if (moveDir !== 0) {
        this.facing = moveDir;
        this.vx += moveDir * this.accel;
        if (Math.abs(this.vx) > this.speed) {
          this.vx = moveDir * this.speed;
        }
        if (this.isGrounded && Math.random() < 0.25) {
          particles.emitDust(this.x + this.width / 2, this.y + this.height, this.facing);
        }
      } else {
        this.vx *= this.friction;
        if (Math.abs(this.vx) < 0.1) this.vx = 0;
      }

      this.isCrouching = input.down && this.isGrounded;

      if (this.isGrounded) {
        this.coyoteTimer = 7;
        this.doubleJumpAvailable = true;
      } else {
        if (this.coyoteTimer > 0) this.coyoteTimer--;
      }

      if (input.jumpPressed) {
        this.jumpBufferTimer = 6;
      } else if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer--;
      }

      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          this.vy = this.jumpForce;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.isGrounded = false;
          sound.jump();
          particles.emitDust(this.x + this.width / 2, this.y + this.height, 0);
        } else if (this.isWallSliding && this.isTouchingWall !== 0) {
          this.vy = this.jumpForce * 0.95;
          this.vx = -this.isTouchingWall * this.speed * 1.25;
          this.facing = -this.isTouchingWall;
          this.jumpBufferTimer = 0;
          this.isWallSliding = false;
          sound.wallJump();
          particles.emit(this.x + (this.isTouchingWall > 0 ? this.width : 0), this.y + this.height / 2, '#fff', 6, 2, 3, 15);
        } else if (this.doubleJumpAvailable) {
          this.vy = this.jumpForce * 0.88;
          this.doubleJumpAvailable = false;
          this.jumpBufferTimer = 0;
          sound.doubleJump();
          particles.emit(this.x + this.width / 2, this.y + this.height, '#9d4edd', 10, 2.5, 3, 20);
        }
      }

      if (!input.jump && this.vy < -2.5) {
        this.vy *= 0.55;
      }

      if (this.isWallSliding && this.vy > 0) {
        this.vy = Math.min(this.vy + this.gravity * 0.35, 2.0);
        if (Math.random() < 0.2) {
          particles.emit(this.x + (this.isTouchingWall > 0 ? this.width : 0), this.y + this.height * 0.7, '#fff', 2, 1, 2, 10);
        }
      } else {
        this.vy = Math.min(this.vy + this.gravity, this.maxFallSpeed);
      }
    }

    this.handleHorizontalCollisions(level);
    this.handleVerticalCollisions(level, sound, particles);
    this.checkWallSlide(input, level);
    this.updateAnimation();
  }

  handleHorizontalCollisions(level) {
    this.x += this.vx;
    const tileW = level.tileSize;
    const leftTile = Math.floor(this.x / tileW);
    const rightTile = Math.floor((this.x + this.width) / tileW);
    const topTile = Math.floor(this.y / tileW);
    const bottomTile = Math.floor((this.y + this.height - 1) / tileW);

    for (let r = topTile; r <= bottomTile; r++) {
      for (let c = leftTile; c <= rightTile; c++) {
        if (level.isSolid(c, r)) {
          if (this.vx > 0) {
            this.x = c * tileW - this.width;
            this.vx = 0;
          } else if (this.vx < 0) {
            this.x = (c + 1) * tileW;
            this.vx = 0;
          }
        }
      }
    }
  }

  handleVerticalCollisions(level, sound, particles) {
    this.y += this.vy;
    const tileW = level.tileSize;
    const leftTile = Math.floor((this.x + 2) / tileW);
    const rightTile = Math.floor((this.x + this.width - 3) / tileW);
    const topTile = Math.floor(this.y / tileW);
    const bottomTile = Math.floor((this.y + this.height) / tileW);

    const wasGrounded = this.isGrounded;
    this.isGrounded = false;

    for (let r = topTile; r <= bottomTile; r++) {
      for (let c = leftTile; c <= rightTile; c++) {
        if (level.isSolid(c, r)) {
          if (this.vy > 0) {
            this.y = r * tileW - this.height;
            this.vy = 0;
            this.isGrounded = true;
            if (!wasGrounded) {
              particles.emitDust(this.x + this.width / 2, this.y + this.height, 0);
            }
          } else if (this.vy < 0) {
            this.y = (r + 1) * tileW;
            this.vy = 0;
          }
        }
      }
    }
  }

  checkWallSlide(input, level) {
    this.isTouchingWall = 0;
    this.isWallSliding = false;
    if (this.isGrounded || this.isDashing) return;

    const tileW = level.tileSize;
    const midY = Math.floor((this.y + this.height / 2) / tileW);

    const leftX = Math.floor((this.x - 2) / tileW);
    if (level.isSolid(leftX, midY)) this.isTouchingWall = -1;

    const rightX = Math.floor((this.x + this.width + 2) / tileW);
    if (level.isSolid(rightX, midY)) this.isTouchingWall = 1;

    if (this.isTouchingWall !== 0 && ((this.isTouchingWall === -1 && input.left) || (this.isTouchingWall === 1 && input.right))) {
      this.isWallSliding = true;
    }
  }

  updateAnimation() {
    this.animTimer++;
    if (this.isDashing) {
      this.state = 'dash';
    } else if (this.isWallSliding) {
      this.state = 'wall';
    } else if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(this.vx) > 0.3) {
      this.state = 'run';
    } else {
      this.state = 'idle';
    }

    if (this.animTimer % 7 === 0) {
      this.animFrame = (this.animFrame + 1) % 4;
    }
  }

  draw(ctx, cameraX, cameraY) {
    if (this.isDead) return;
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer / 4) % 2 === 0) return;

    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);

    ctx.save();
    ctx.translate(rx + this.width / 2, ry + this.height / 2);
    ctx.scale(this.facing, 1);

    const px = -this.width / 2;
    const py = -this.height / 2;

    const capeWave = (this.state === 'run' ? Math.sin(this.animFrame) * 3 : 0) + (this.isDashing ? -6 : 0);
    ctx.fillStyle = '#4361ee';
    ctx.fillRect(px - 4, py + 8, 5, 14);
    ctx.fillStyle = '#3a0ca3';
    ctx.fillRect(px - 6 + capeWave, py + 12, 6, 12);

    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(px + 4, py + 8, 14, 12);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(px + 8, py + 11, 6, 6);

    ctx.fillStyle = '#ffb703';
    ctx.fillRect(px + 4, py, 14, 8);
    ctx.fillStyle = '#ff2a6d';
    ctx.fillRect(px + 3, py + 3, 16, 3);
    ctx.fillStyle = '#ffdfba';
    ctx.fillRect(px + 6, py + 5, 10, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 12, py + 6, 2, 3);

    ctx.fillStyle = '#8d99ae';
    if (this.state === 'run') {
      const legOffset = (this.animFrame % 2 === 0) ? 3 : -3;
      ctx.fillRect(px + 5 + legOffset, py + 20, 4, 8);
      ctx.fillRect(px + 13 - legOffset, py + 20, 4, 8);
    } else if (this.state === 'jump') {
      ctx.fillRect(px + 4, py + 18, 5, 6);
      ctx.fillRect(px + 12, py + 20, 5, 6);
    } else if (this.state === 'wall') {
      ctx.fillRect(px + 3, py + 19, 6, 7);
      ctx.fillRect(px + 10, py + 17, 6, 7);
    } else {
      const breathe = (this.animFrame % 2 === 0) ? 0 : 1;
      ctx.fillRect(px + 5, py + 20 - breathe, 4, 8 + breathe);
      ctx.fillRect(px + 13, py + 20 - breathe, 4, 8 + breathe);
    }

    ctx.restore();
  }
}

// ==========================================
// 4. 적(몬스터) & 기믹 오브젝트 클래스들
// ==========================================
class Enemy {
  constructor(x, y, type = 'slime') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.width = type === 'slime' ? 24 : (type === 'bat' ? 20 : 26);
    this.height = type === 'slime' ? 18 : (type === 'bat' ? 18 : 30);
    this.vx = type === 'bat' ? 1.5 : 1.2;
    this.startX = x;
    this.startY = y;
    this.patrolRange = type === 'bat' ? 120 : 80;
    this.facing = 1;
    this.isDead = false;
    this.animTimer = Math.floor(Math.random() * 20);
  }

  update(level, player, particles, sound, camera) {
    if (this.isDead) return 0;
    this.animTimer++;

    if (this.type === 'slime') {
      this.x += this.vx * this.facing;
      if (Math.abs(this.x - this.startX) > this.patrolRange) this.facing *= -1;
      const frontX = Math.floor((this.x + (this.facing > 0 ? this.width + 4 : -4)) / level.tileSize);
      const underY = Math.floor((this.y + this.height + 4) / level.tileSize);
      if (!level.isSolid(frontX, underY) || level.isSolid(frontX, Math.floor(this.y / level.tileSize))) {
        this.facing *= -1;
      }
    } else if (this.type === 'bat') {
      this.x += this.vx * this.facing;
      this.y = this.startY + Math.sin(this.animTimer * 0.08) * 25;
      if (Math.abs(this.x - this.startX) > this.patrolRange) this.facing *= -1;
    } else if (this.type === 'skeleton') {
      this.x += this.vx * 0.8 * this.facing;
      if (Math.abs(this.x - this.startX) > this.patrolRange) this.facing *= -1;
    }

    if (!player.isDead && this.checkCollision(player)) {
      const playerBottom = player.y + player.height;
      const enemyTop = this.y + 6;

      if (player.vy > 0 && playerBottom <= enemyTop + 10 && !player.isGrounded) {
        this.isDead = true;
        player.vy = -7.5;
        player.doubleJumpAvailable = true;
        sound.stomp();
        camera.shake(4, 10);
        particles.emit(this.x + this.width / 2, this.y + this.height / 2, this.type === 'slime' ? '#05ffa1' : '#ffb830', 16, 3, 3, 25);
        particles.addFloatingText('+300 STOMP!', this.x + this.width / 2, this.y, '#05ffa1', 10);
        return 300;
      } else {
        player.takeDamage(1, sound, particles, camera);
      }
    }
    return 0;
  }

  checkCollision(p) {
    return (
      p.x < this.x + this.width &&
      p.x + p.width > this.x &&
      p.y < this.y + this.height &&
      p.y + p.height > this.y
    );
  }

  draw(ctx, cameraX, cameraY) {
    if (this.isDead) return;
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);

    ctx.save();
    if (this.type === 'slime') {
      const squish = Math.sin(this.animTimer * 0.2) * 2;
      ctx.fillStyle = '#05ffa1';
      ctx.fillRect(rx, ry + squish, this.width, this.height - squish);
      ctx.fillStyle = '#00bd70';
      ctx.fillRect(rx + 2, ry + 2 + squish, this.width - 4, 4);
      ctx.fillStyle = '#000';
      const eyeOffset = this.facing > 0 ? 14 : 4;
      ctx.fillRect(rx + eyeOffset, ry + 6 + squish, 3, 4);
      ctx.fillRect(rx + eyeOffset + 5, ry + 6 + squish, 3, 4);
    } else if (this.type === 'bat') {
      ctx.fillStyle = '#9d4edd';
      const wing = Math.sin(this.animTimer * 0.35) * 6;
      ctx.fillRect(rx - 4, ry + 4 + wing, 8, 4);
      ctx.fillRect(rx + this.width - 4, ry + 4 + wing, 8, 4);
      ctx.fillStyle = '#ff2a6d';
      ctx.fillRect(rx + 4, ry + 2, 12, 14);
      ctx.fillStyle = '#ffea00';
      ctx.fillRect(rx + 6, ry + 5, 2, 2);
      ctx.fillRect(rx + 12, ry + 5, 2, 2);
    } else {
      ctx.fillStyle = '#e0e1dd';
      ctx.fillRect(rx + 4, ry, 18, 12);
      ctx.fillStyle = '#000';
      ctx.fillRect(rx + 7, ry + 4, 3, 4);
      ctx.fillRect(rx + 14, ry + 4, 3, 4);
      ctx.fillStyle = '#778da9';
      ctx.fillRect(rx + 6, ry + 13, 14, 10);
      ctx.fillStyle = '#415a77';
      ctx.fillRect(rx + 6, ry + 23, 4, 7);
      ctx.fillRect(rx + 16, ry + 23, 4, 7);
    }
    ctx.restore();
  }
}

class SpringPad {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 16;
    this.bounceTimer = 0;
  }

  update(player, sound, particles) {
    if (this.bounceTimer > 0) this.bounceTimer--;

    if (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y + player.height >= this.y &&
      player.y + player.height <= this.y + 14 &&
      player.vy >= 0
    ) {
      player.vy = -12.5;
      player.doubleJumpAvailable = true;
      this.bounceTimer = 12;
      sound.spring();
      particles.emit(this.x + this.width / 2, this.y, '#ff2a6d', 12, 3.5, 3, 20);
      particles.addFloatingText('SUPER BOUNCE!', this.x + this.width / 2, this.y - 10, '#ff2a6d', 9);
    }
  }

  draw(ctx, cameraX, cameraY) {
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);
    const squash = this.bounceTimer > 0 ? 5 : 0;

    ctx.fillStyle = '#4a4e69';
    ctx.fillRect(rx + 2, ry + 10 + squash, 24, 6 - squash);
    ctx.fillStyle = '#ff2a6d';
    ctx.fillRect(rx, ry + squash, 28, 10);
    ctx.fillStyle = '#fff';
    ctx.fillRect(rx + 4, ry + 3 + squash, 4, 4);
    ctx.fillRect(rx + 18, ry + 3 + squash, 4, 4);
  }
}

class Collectible {
  constructor(x, y, type = 'gem') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.width = 16;
    this.height = 16;
    this.isCollected = false;
    this.animTimer = Math.floor(Math.random() * 30);
  }

  update(player, sound, particles) {
    if (this.isCollected) return null;
    this.animTimer++;

    if (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y < this.y + this.height &&
      player.y + player.height > this.y
    ) {
      this.isCollected = true;
      if (this.type === 'gem') {
        sound.gem();
        particles.emit(this.x + 8, this.y + 8, '#00f0ff', 14, 3, 3, 25);
        particles.addFloatingText('+500 💎', this.x + 8, this.y, '#00f0ff', 9);
        return { type: 'gem', score: 500 };
      } else {
        sound.coin();
        particles.emit(this.x + 8, this.y + 8, '#ffb830', 8, 2, 2.5, 18);
        particles.addFloatingText('+100 🪙', this.x + 8, this.y, '#ffb830', 8);
        return { type: 'coin', score: 100 };
      }
    }
    return null;
  }

  draw(ctx, cameraX, cameraY) {
    if (this.isCollected) return;
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y + Math.sin(this.animTimer * 0.1) * 3 - cameraY);

    if (this.type === 'gem') {
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.moveTo(rx + 8, ry);
      ctx.lineTo(rx + 16, ry + 8);
      ctx.lineTo(rx + 8, ry + 16);
      ctx.lineTo(rx, ry + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(rx + 6, ry + 4, 3, 3);
    } else {
      const scaleX = Math.abs(Math.cos(this.animTimer * 0.12));
      ctx.save();
      ctx.translate(rx + 8, ry + 8);
      ctx.scale(scaleX, 1);
      ctx.fillStyle = '#ffb830';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeaa7';
      ctx.fillRect(-2, -5, 4, 10);
      ctx.restore();
    }
  }
}

class Checkpoint {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 24;
    this.height = 36;
    this.activated = false;
    this.flameTimer = 0;
  }

  update(player, sound, particles) {
    this.flameTimer++;
    if (!this.activated) {
      if (
        player.x < this.x + this.width &&
        player.x + player.width > this.x &&
        player.y < this.y + this.height &&
        player.y + player.height > this.y
      ) {
        this.activated = true;
        player.spawnX = this.x;
        player.spawnY = this.y;
        sound.checkpoint();
        particles.emit(this.x + 12, this.y + 6, '#00f0ff', 25, 3.5, 3, 35);
        particles.addFloatingText('CHECKPOINT ACTIVATED!', this.x + 12, this.y - 12, '#00f0ff', 9);
      }
    }
  }

  draw(ctx, cameraX, cameraY) {
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);

    ctx.fillStyle = '#4a4e69';
    ctx.fillRect(rx + 4, ry + 14, 16, 22);
    ctx.fillStyle = '#22223b';
    ctx.fillRect(rx + 2, ry + 32, 20, 4);

    if (this.activated) {
      const flame = Math.sin(this.flameTimer * 0.25) * 3;
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(rx + 6, ry + 4 + flame, 12, 10);
      ctx.fillStyle = '#fff';
      ctx.fillRect(rx + 9, ry + 7 + flame, 6, 6);
    } else {
      ctx.fillStyle = '#1e1e24';
      ctx.fillRect(rx + 8, ry + 10, 8, 4);
    }
  }
}

class EternalCrystalGoal {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 36;
    this.height = 54;
    this.animTimer = 0;
  }

  update(player, sound, particles, camera) {
    this.animTimer++;
    if (this.animTimer % 4 === 0) {
      particles.emit(
        this.x + 18 + (Math.random() * 30 - 15),
        this.y + 20 + (Math.random() * 30 - 15),
        Math.random() < 0.5 ? '#00f0ff' : '#ff2a6d',
        1, 1, 2.5, 25, -0.05
      );
    }

    return (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y < this.y + this.height &&
      player.y + player.height > this.y
    );
  }

  draw(ctx, cameraX, cameraY) {
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);
    const floatY = Math.sin(this.animTimer * 0.06) * 6;

    ctx.fillStyle = '#ffd166';
    ctx.fillRect(rx + 2, ry + 44, 32, 10);
    ctx.fillStyle = '#e76f51';
    ctx.fillRect(rx + 6, ry + 36, 24, 8);

    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(this.animTimer * 0.1) * 0.15;
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(rx - 10, ry - 60, 56, 110);
    ctx.restore();

    ctx.save();
    ctx.translate(rx + 18, ry + 18 + floatY);

    const grad = ctx.createLinearGradient(-15, -20, 15, 20);
    grad.addColorStop(0, '#00f0ff');
    grad.addColorStop(0.5, '#9d4edd');
    grad.addColorStop(1, '#ff2a6d');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(16, -6);
    ctx.lineTo(12, 18);
    ctx.lineTo(-12, 18);
    ctx.lineTo(-16, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(8, -6);
    ctx.lineTo(0, 14);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

class PortalGate {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 46;
    this.animTimer = 0;
  }

  update(player, particles) {
    this.animTimer++;
    if (this.animTimer % 6 === 0) {
      particles.emit(this.x + 15, this.y + 23, '#9d4edd', 1, 1.2, 2.5, 20, -0.05);
    }
    return (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y < this.y + this.height &&
      player.y + player.height > this.y
    );
  }

  draw(ctx, cameraX, cameraY) {
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);

    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(rx, ry, 6, 46);
    ctx.fillRect(rx + 24, ry, 6, 46);
    ctx.fillRect(rx, ry, 30, 8);

    const scale = Math.sin(this.animTimer * 0.1) * 0.15 + 0.85;
    ctx.save();
    ctx.translate(rx + 15, ry + 26);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#7209b7';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class SpikeTrap {
  constructor(x, y, w = 32, h = 14) {
    this.x = x;
    this.y = y;
    this.width = w;
    this.height = h;
  }

  update(player, sound, particles, camera) {
    if (
      player.x < this.x + this.width &&
      player.x + player.width > this.x &&
      player.y < this.y + this.height &&
      player.y + player.height > this.y
    ) {
      player.takeDamage(1, sound, particles, camera);
    }
  }

  draw(ctx, cameraX, cameraY) {
    const rx = Math.round(this.x - cameraX);
    const ry = Math.round(this.y - cameraY);

    ctx.fillStyle = '#e63946';
    const spikeCount = Math.floor(this.width / 8);
    for (let i = 0; i < spikeCount; i++) {
      ctx.beginPath();
      ctx.moveTo(rx + i * 8, ry + this.height);
      ctx.lineTo(rx + i * 8 + 4, ry);
      ctx.lineTo(rx + i * 8 + 8, ry + this.height);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ==========================================
// 5. 스테이지 & 타일맵 생성기
// ==========================================
class LevelManager {
  constructor() {
    this.tileSize = 32;
    this.currentStageIndex = 0;
    this.stageNames = [
      '신비의 비취 숲 (Emerald Forest)',
      '시간의 유적 (Ruins of Eternity)',
      '용암 심연: 영원의 크리스탈 (Magma Core)'
    ];
  }

  getStageData(index) {
    this.currentStageIndex = index;
    if (index === 0) return this.buildStage1();
    if (index === 1) return this.buildStage2();
    return this.buildStage3();
  }

  isSolid(c, r) {
    if (r < 0 || r >= this.mapHeight || c < 0 || c >= this.mapWidth) return true;
    return this.tiles[r][c] === 1;
  }

  buildStage1() {
    this.mapWidth = 65;
    this.mapHeight = 18;
    this.tiles = Array(this.mapHeight).fill(null).map(() => Array(this.mapWidth).fill(0));

    for (let c = 0; c < this.mapWidth; c++) {
      this.tiles[16][c] = 1;
      this.tiles[17][c] = 1;
    }

    for (let c = 18; c <= 21; c++) { this.tiles[16][c] = 0; this.tiles[17][c] = 0; }
    for (let c = 38; c <= 42; c++) { this.tiles[16][c] = 0; this.tiles[17][c] = 0; }

    const addPlat = (x, y, w) => { for (let i = 0; i < w; i++) this.tiles[y][x + i] = 1; };
    addPlat(6, 13, 4);
    addPlat(12, 10, 4);
    addPlat(19, 12, 3);
    addPlat(25, 14, 5);
    addPlat(28, 10, 4);
    addPlat(34, 7, 5);
    addPlat(40, 11, 3);
    addPlat(46, 13, 6);
    addPlat(54, 9, 6);

    for (let r = 7; r <= 15; r++) { this.tiles[r][52] = 1; }

    return {
      tiles: this.tiles,
      width: this.mapWidth,
      height: this.mapHeight,
      playerStart: { x: 80, y: 440 },
      enemies: [
        new Enemy(300, 480, 'slime'),
        new Enemy(820, 480, 'slime'),
        new Enemy(450, 220, 'bat'),
        new Enemy(1100, 300, 'bat'),
        new Enemy(1500, 480, 'slime')
      ],
      springs: [
        new SpringPad(200, 496),
        new SpringPad(900, 496)
      ],
      collectibles: [
        new Collectible(220, 380, 'coin'),
        new Collectible(240, 380, 'coin'),
        new Collectible(400, 280, 'gem'),
        new Collectible(620, 340, 'coin'),
        new Collectible(920, 260, 'gem'),
        new Collectible(1120, 180, 'gem'),
        new Collectible(1500, 380, 'coin'),
        new Collectible(1750, 240, 'gem')
      ],
      spikes: [
        new SpikeTrap(580, 500, 64, 12),
        new SpikeTrap(1220, 500, 64, 12)
      ],
      checkpoints: [
        new Checkpoint(860, 476)
      ],
      portal: new PortalGate(1940, 242),
      goal: null,
      theme: 'forest'
    };
  }

  buildStage2() {
    this.mapWidth = 72;
    this.mapHeight = 20;
    this.tiles = Array(this.mapHeight).fill(null).map(() => Array(this.mapWidth).fill(0));

    for (let c = 0; c < this.mapWidth; c++) {
      this.tiles[18][c] = 1;
      this.tiles[19][c] = 1;
    }

    const addPlat = (x, y, w) => { for (let i = 0; i < w; i++) this.tiles[y][x + i] = 1; };
    const addWall = (x, y1, y2) => { for (let r = y1; r <= y2; r++) this.tiles[r][x] = 1; };

    addWall(14, 6, 17);
    addWall(18, 6, 14);

    addPlat(4, 15, 4);
    addPlat(8, 12, 4);
    addPlat(22, 14, 6);
    addPlat(30, 11, 5);
    addPlat(38, 8, 6);

    for (let c = 28; c <= 34; c++) { this.tiles[18][c] = 0; this.tiles[19][c] = 0; }
    for (let c = 46; c <= 52; c++) { this.tiles[18][c] = 0; this.tiles[19][c] = 0; }

    addWall(44, 4, 17);
    addPlat(46, 13, 3);
    addPlat(50, 9, 3);
    addPlat(55, 14, 6);
    addPlat(62, 10, 8);

    return {
      tiles: this.tiles,
      width: this.mapWidth,
      height: this.mapHeight,
      playerStart: { x: 70, y: 500 },
      enemies: [
        new Enemy(280, 440, 'skeleton'),
        new Enemy(500, 300, 'bat'),
        new Enemy(740, 410, 'slime'),
        new Enemy(1000, 220, 'bat'),
        new Enemy(1400, 380, 'skeleton'),
        new Enemy(1800, 410, 'skeleton')
      ],
      springs: [
        new SpringPad(420, 560),
        new SpringPad(1480, 560)
      ],
      collectibles: [
        new Collectible(280, 340, 'gem'),
        new Collectible(510, 150, 'gem'),
        new Collectible(720, 400, 'coin'),
        new Collectible(980, 300, 'coin'),
        new Collectible(1240, 210, 'gem'),
        new Collectible(1620, 360, 'gem'),
        new Collectible(1780, 280, 'coin'),
        new Collectible(2050, 270, 'gem')
      ],
      spikes: [
        new SpikeTrap(280, 564, 96, 12),
        new SpikeTrap(900, 564, 160, 12),
        new SpikeTrap(1480, 564, 96, 12)
      ],
      checkpoints: [
        new Checkpoint(1180, 538)
      ],
      portal: new PortalGate(2150, 274),
      goal: null,
      theme: 'ruins'
    };
  }

  buildStage3() {
    this.mapWidth = 76;
    this.mapHeight = 22;
    this.tiles = Array(this.mapHeight).fill(null).map(() => Array(this.mapWidth).fill(0));

    for (let c = 0; c < this.mapWidth; c++) {
      this.tiles[20][c] = 1;
      this.tiles[21][c] = 1;
    }

    const addPlat = (x, y, w) => { for (let i = 0; i < w; i++) this.tiles[y][x + i] = 1; };
    const addWall = (x, y1, y2) => { for (let r = y1; r <= y2; r++) this.tiles[r][x] = 1; };

    for (let c = 12; c <= 20; c++) { this.tiles[20][c] = 0; this.tiles[21][c] = 0; }
    for (let c = 32; c <= 42; c++) { this.tiles[20][c] = 0; this.tiles[21][c] = 0; }
    for (let c = 54; c <= 62; c++) { this.tiles[20][c] = 0; this.tiles[21][c] = 0; }

    addPlat(4, 16, 5);
    addPlat(13, 13, 3);
    addPlat(18, 9, 3);
    addPlat(23, 14, 5);

    addWall(30, 4, 18);
    addWall(34, 4, 14);

    addPlat(36, 12, 3);
    addPlat(40, 8, 3);
    addPlat(45, 14, 6);

    addWall(52, 3, 18);
    addPlat(54, 15, 3);
    addPlat(59, 11, 3);
    addPlat(64, 7, 10);

    return {
      tiles: this.tiles,
      width: this.mapWidth,
      height: this.mapHeight,
      playerStart: { x: 60, y: 460 },
      enemies: [
        new Enemy(300, 400, 'bat'),
        new Enemy(760, 400, 'skeleton'),
        new Enemy(1160, 320, 'bat'),
        new Enemy(1480, 400, 'skeleton'),
        new Enemy(1750, 300, 'bat')
      ],
      springs: [
        new SpringPad(200, 624),
        new SpringPad(980, 624),
        new SpringPad(1700, 624)
      ],
      collectibles: [
        new Collectible(420, 240, 'gem'),
        new Collectible(580, 240, 'gem'),
        new Collectible(760, 400, 'coin'),
        new Collectible(1160, 220, 'gem'),
        new Collectible(1300, 220, 'gem'),
        new Collectible(1500, 400, 'coin'),
        new Collectible(1920, 300, 'gem')
      ],
      spikes: [
        new SpikeTrap(384, 628, 256, 16),
        new SpikeTrap(1024, 628, 320, 16),
        new SpikeTrap(1728, 628, 256, 16)
      ],
      checkpoints: [
        new Checkpoint(1440, 412)
      ],
      portal: null,
      goal: new EternalCrystalGoal(2120, 168),
      theme: 'magma'
    };
  }
}

// ==========================================
// 6. 2D 카메라 뷰포트
// ==========================================
class Camera {
  constructor(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.x = 0;
    this.y = 0;
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
  }

  shake(intensity = 5, duration = 10) {
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
  }

  follow(target, mapWidth, mapHeight, tileSize) {
    const targetX = target.x + target.width / 2 - this.viewW / 2 + target.facing * 40;
    const targetY = target.y + target.height / 2 - this.viewH / 2 - 20;

    this.x += (targetX - this.x) * 0.09;
    this.y += (targetY - this.y) * 0.09;

    const maxX = mapWidth * tileSize - this.viewW;
    const maxY = mapHeight * tileSize - this.viewH;

    this.x = Math.max(0, Math.min(this.x, Math.max(0, maxX)));
    this.y = Math.max(0, Math.min(this.y, Math.max(0, maxY)));

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeDuration > 0) {
      shakeX = (Math.random() * 2 - 1) * this.shakeIntensity;
      shakeY = (Math.random() * 2 - 1) * this.shakeIntensity;
      this.shakeDuration--;
    }

    return {
      x: Math.round(this.x + shakeX),
      y: Math.round(this.y + shakeY)
    };
  }
}

// ==========================================
// 7. 메인 게임 컨트롤러 & 루프
// ==========================================
class GameEngine {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.levelManager = new LevelManager();
    this.camera = new Camera(this.canvas.width, this.canvas.height);

    this.state = 'PLAYING'; // 즉시 플레이 모드로 시작!
    this.stageIndex = 0;
    this.score = 0;
    this.coins = 0;
    this.gems = 0;
    this.gameStartTime = Date.now();
    this.elapsedSeconds = 0;

    this.input = {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      jumpPressed: false,
      dash: false
    };

    this.bindEvents();
    this.loadStage(0);

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      this.sound.ensureContext();

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.input.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.input.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.input.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.input.down = true;

      if (e.code === 'Space') {
        if (!this.input.jump) this.input.jumpPressed = true;
        this.input.jump = true;
      }

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
        this.input.dash = true;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        this.togglePause();
      }

      if (e.code === 'KeyM') {
        this.toggleSound();
      }

      if (e.code === 'KeyH') {
        this.toggleHelp();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.input.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') this.input.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') this.input.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') this.input.down = false;
      if (e.code === 'Space') {
        this.input.jump = false;
        this.input.jumpPressed = false;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
        this.input.dash = false;
      }
    });

    document.getElementById('btnToggleSound')?.addEventListener('click', () => {
      this.sound.ensureContext();
      this.toggleSound();
    });

    document.getElementById('btnToggleHelp')?.addEventListener('click', () => this.toggleHelp());
    document.getElementById('btnCloseHowTo')?.addEventListener('click', () => this.toggleHelp());
    document.getElementById('btnModalClose')?.addEventListener('click', () => this.toggleHelp());

    document.getElementById('btnPause')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btnResume')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btnRestartLevel')?.addEventListener('click', () => {
      this.togglePause();
      this.loadStage(this.stageIndex);
    });

    document.getElementById('btnRestart')?.addEventListener('click', () => this.restartGame());
    document.getElementById('btnPlayAgain')?.addEventListener('click', () => this.restartGame());
  }

  toggleHelp() {
    const modal = document.getElementById('howToPlayModal');
    if (modal) {
      modal.classList.toggle('hidden');
    }
  }

  toggleSound() {
    const isEnabled = this.sound.toggle();
    const icon = document.getElementById('soundIcon');
    if (icon) icon.textContent = isEnabled ? '🔊' : '🔇';
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      document.getElementById('pauseOverlay')?.classList.remove('hidden');
      this.sound.stopBGM();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      document.getElementById('pauseOverlay')?.classList.add('hidden');
      this.sound.startBGM(this.currentStageData.theme);
    }
  }

  restartGame() {
    this.state = 'PLAYING';
    this.stageIndex = 0;
    this.score = 0;
    this.coins = 0;
    this.gems = 0;
    this.elapsedSeconds = 0;
    this.gameStartTime = Date.now();

    document.getElementById('gameOverScreen')?.classList.add('hidden');
    document.getElementById('victoryScreen')?.classList.add('hidden');

    this.loadStage(0);
  }

  loadStage(index) {
    this.stageIndex = index;
    this.currentStageData = this.levelManager.getStageData(index);

    if (!this.player) {
      this.player = new Player(this.currentStageData.playerStart.x, this.currentStageData.playerStart.y);
    } else {
      this.player.reset(this.currentStageData.playerStart.x, this.currentStageData.playerStart.y);
    }

    this.particles.clear();

    const stageEl = document.getElementById('hudStageNum');
    if (stageEl) stageEl.textContent = `${index + 1}-1`;
    const zoneEl = document.getElementById('hudZoneName');
    if (zoneEl) zoneEl.textContent = this.levelManager.stageNames[index];

    if (this.state === 'PLAYING') {
      const bgmTracks = ['stage1', 'stage2', 'stage3'];
      this.sound.startBGM(bgmTracks[index]);
    }
  }

  advanceToNextStage() {
    this.sound.levelClear();
    this.score += 2000;
    this.particles.addFloatingText('STAGE CLEAR! +2000', this.player.x, this.player.y - 20, '#00f0ff', 12);

    if (this.stageIndex + 1 < 3) {
      setTimeout(() => {
        this.loadStage(this.stageIndex + 1);
      }, 1000);
    } else {
      this.triggerVictory();
    }
  }

  triggerVictory() {
    this.state = 'VICTORY';
    this.sound.stopBGM();
    this.sound.levelClear();

    const min = String(Math.floor(this.elapsedSeconds / 60)).padStart(2, '0');
    const sec = String(this.elapsedSeconds % 60).padStart(2, '0');

    const vTime = document.getElementById('vTime');
    if (vTime) vTime.textContent = `${min}:${sec}`;
    const vScore = document.getElementById('vScore');
    if (vScore) vScore.textContent = this.formatScore(this.score);
    const vCollectibles = document.getElementById('vCollectibles');
    if (vCollectibles) vCollectibles.textContent = `${this.gems} Gems / ${this.coins} Coins`;

    let rank = 'B';
    if (this.score >= 12000 && this.elapsedSeconds < 180) rank = 'S';
    else if (this.score >= 8000) rank = 'A';
    const vRank = document.getElementById('vRank');
    if (vRank) vRank.textContent = rank;

    document.getElementById('victoryScreen')?.classList.remove('hidden');
  }

  triggerGameOver() {
    this.state = 'GAMEOVER';
    this.sound.stopBGM();

    const goScore = document.getElementById('goFinalScore');
    if (goScore) goScore.textContent = this.formatScore(this.score);
    const goStg = document.getElementById('goStage');
    if (goStg) goStg.textContent = `STAGE ${this.stageIndex + 1}`;

    document.getElementById('gameOverScreen')?.classList.remove('hidden');

    let count = 9;
    const cntEl = document.getElementById('continueCount');
    if (cntEl) cntEl.textContent = count;
    const cntTimer = setInterval(() => {
      if (this.state !== 'GAMEOVER') {
        clearInterval(cntTimer);
        return;
      }
      count--;
      if (cntEl) cntEl.textContent = count;
      if (count <= 0) {
        clearInterval(cntTimer);
        this.restartGame();
      }
    }, 1000);
  }

  formatScore(val) {
    return String(val).padStart(6, '0');
  }

  updateHUD() {
    const heartsEl = document.getElementById('hudHearts');
    if (heartsEl && this.player) {
      let heartsHtml = '';
      for (let i = 0; i < this.player.maxHp; i++) {
        heartsHtml += i < this.player.hp ? '❤️' : '🖤';
      }
      heartsEl.innerHTML = heartsHtml;
    }

    const hudGems = document.getElementById('hudGems');
    if (hudGems) hudGems.textContent = this.gems;
    const hudCoins = document.getElementById('hudCoins');
    if (hudCoins) hudCoins.textContent = this.coins;
    const hudScore = document.getElementById('hudScore');
    if (hudScore) hudScore.textContent = this.formatScore(this.score);

    if (this.state === 'PLAYING') {
      this.elapsedSeconds = Math.floor((Date.now() - this.gameStartTime) / 1000);
      const min = String(Math.floor(this.elapsedSeconds / 60)).padStart(2, '0');
      const sec = String(this.elapsedSeconds % 60).padStart(2, '0');
      const hudTimer = document.getElementById('hudTimer');
      if (hudTimer) hudTimer.textContent = `${min}:${sec}`;
    }
  }

  gameLoop(timestamp) {
    const dt = timestamp - this.lastTime;
    this.lastTime = timestamp;

    if (this.state === 'PLAYING') {
      this.update();
      this.updateHUD();
    }

    this.render();
    this.input.jumpPressed = false;

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  update() {
    const stage = this.currentStageData;
    if (!stage) return;

    this.player.update(this.input, stage, this.sound, this.particles, this.camera);

    if (this.player.y > stage.height * stage.tileSize + 60 && !this.player.isDead) {
      this.player.takeDamage(3, this.sound, this.particles, this.camera);
    }

    if (this.player.isDead && this.state === 'PLAYING') {
      setTimeout(() => this.triggerGameOver(), 1200);
    }

    if (stage.enemies) {
      for (const enemy of stage.enemies) {
        const reward = enemy.update(stage, this.player, this.particles, this.sound, this.camera);
        if (reward > 0) this.score += reward;
      }
    }

    if (stage.springs) {
      for (const spring of stage.springs) {
        spring.update(this.player, this.sound, this.particles);
      }
    }

    if (stage.collectibles) {
      for (const item of stage.collectibles) {
        const res = item.update(this.player, this.sound, this.particles);
        if (res) {
          this.score += res.score;
          if (res.type === 'gem') this.gems++;
          if (res.type === 'coin') this.coins++;
        }
      }
    }

    if (stage.spikes) {
      for (const spike of stage.spikes) {
        spike.update(this.player, this.sound, this.particles, this.camera);
      }
    }

    if (stage.checkpoints) {
      for (const cp of stage.checkpoints) {
        cp.update(this.player, this.sound, this.particles);
      }
    }

    if (stage.portal && stage.portal.update(this.player, this.particles)) {
      this.advanceToNextStage();
    }

    if (stage.goal && stage.goal.update(this.player, this.sound, this.particles, this.camera)) {
      this.triggerVictory();
    }

    this.particles.update();
  }

  render() {
    const ctx = this.ctx;
    const stage = this.currentStageData;
    if (!stage) return;

    const cam = this.camera.follow(this.player || { x: 0, y: 0, width: 0, height: 0, facing: 1 }, stage.width, stage.height, stage.tileSize);

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawParallaxBackground(ctx, cam, stage.theme);
    this.drawTilemap(ctx, cam, stage);

    if (stage.checkpoints) stage.checkpoints.forEach((c) => c.draw(ctx, cam.x, cam.y));
    if (stage.spikes) stage.spikes.forEach((s) => s.draw(ctx, cam.x, cam.y));
    if (stage.springs) stage.springs.forEach((s) => s.draw(ctx, cam.x, cam.y));
    if (stage.collectibles) stage.collectibles.forEach((c) => c.draw(ctx, cam.x, cam.y));
    if (stage.portal) stage.portal.draw(ctx, cam.x, cam.y);
    if (stage.goal) stage.goal.draw(ctx, cam.x, cam.y);

    if (stage.enemies) stage.enemies.forEach((e) => e.draw(ctx, cam.x, cam.y));
    if (this.player) this.player.draw(ctx, cam.x, cam.y);
    this.particles.draw(ctx, cam.x, cam.y);
  }

  drawParallaxBackground(ctx, cam, theme) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    if (theme === 'forest') {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#0f1b33');
      skyGrad.addColorStop(0.6, '#1c315e');
      skyGrad.addColorStop(1, '#2b580c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#14283b';
      for (let i = -1; i < 4; i++) {
        const bx = i * 360 - (cam.x * 0.15) % 360;
        ctx.beginPath();
        ctx.moveTo(bx, h);
        ctx.lineTo(bx + 180, h - 160);
        ctx.lineTo(bx + 360, h);
        ctx.fill();
      }

      ctx.fillStyle = '#0f381e';
      for (let i = -1; i < 6; i++) {
        const tx = i * 200 - (cam.x * 0.35) % 200;
        ctx.fillRect(tx, h - 90, 80, 90);
        ctx.beginPath();
        ctx.arc(tx + 40, h - 90, 50, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'ruins') {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#0a0518');
      skyGrad.addColorStop(0.7, '#240046');
      skyGrad.addColorStop(1, '#3c096c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#10002b';
      for (let i = -1; i < 5; i++) {
        const px = i * 250 - (cam.x * 0.25) % 250;
        ctx.fillRect(px, 40, 40, h);
        ctx.fillRect(px - 20, 40, 80, 20);
      }
    } else {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#1a0000');
      skyGrad.addColorStop(0.6, '#370617');
      skyGrad.addColorStop(1, '#9d0208');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#200101';
      for (let i = -1; i < 5; i++) {
        const mx = i * 260 - (cam.x * 0.2) % 260;
        ctx.beginPath();
        ctx.moveTo(mx, 0);
        ctx.lineTo(mx + 60, 180);
        ctx.lineTo(mx + 120, 0);
        ctx.fill();
      }
    }
  }

  drawTilemap(ctx, cam, stage) {
    const ts = stage.tileSize;
    const startCol = Math.max(0, Math.floor(cam.x / ts));
    const endCol = Math.min(stage.width - 1, Math.floor((cam.x + this.canvas.width) / ts) + 1);
    const startRow = Math.max(0, Math.floor(cam.y / ts));
    const endRow = Math.min(stage.height - 1, Math.floor((cam.y + this.canvas.height) / ts) + 1);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        if (stage.tiles[r][c] === 1) {
          const rx = Math.round(c * ts - cam.x);
          const ry = Math.round(r * ts - cam.y);

          if (stage.theme === 'forest') {
            ctx.fillStyle = '#402e1b';
            ctx.fillRect(rx, ry, ts, ts);
            if (r > 0 && stage.tiles[r - 1][c] === 0) {
              ctx.fillStyle = '#38b000';
              ctx.fillRect(rx, ry, ts, 7);
              ctx.fillStyle = '#70e000';
              ctx.fillRect(rx, ry, ts, 2);
            }
          } else if (stage.theme === 'ruins') {
            ctx.fillStyle = '#3d348b';
            ctx.fillRect(rx, ry, ts, ts);
            ctx.strokeStyle = '#241e52';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx + 1, ry + 1, ts - 2, ts - 2);
            if ((r + c) % 5 === 0) {
              ctx.fillStyle = '#00f0ff';
              ctx.fillRect(rx + 10, ry + 12, 12, 6);
            }
          } else {
            ctx.fillStyle = '#370617';
            ctx.fillRect(rx, ry, ts, ts);
            ctx.fillStyle = '#6a040f';
            ctx.fillRect(rx + 2, ry + 2, ts - 4, ts - 4);
            if (r > 0 && stage.tiles[r - 1][c] === 0) {
              ctx.fillStyle = '#ffba08';
              ctx.fillRect(rx, ry, ts, 3);
            }
          }
        }
      }
    }
  }
}

// 브라우저 로드 시 즉시 실행
function initGame() {
  if (!window.game) {
    window.game = new GameEngine();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  initGame();
}
