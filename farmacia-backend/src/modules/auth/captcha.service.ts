import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { createHash, randomBytes, randomInt, randomUUID } from 'crypto';

interface CaptchaChallenge {
  answerHash: string;
  expiresAt: number;
  consumed: boolean;
  attempts: number;
}

export interface CaptchaChallengeResponse {
  captchaId: string;
  image: string;
  expiresInSeconds: number;
}

@Injectable()
export class CaptchaService {
  private readonly challenges = new Map<string, CaptchaChallenge>();
  private readonly generationHits = new Map<string, { count: number; resetAt: number }>();
  private readonly ttlMs = 2 * 60 * 1000;
  private readonly maxAttempts = 5;
  private readonly maxGeneratePerWindow = 30;
  private readonly generateWindowMs = 60 * 1000;
  private readonly alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  createChallenge(ip?: string): CaptchaChallengeResponse {
    this.cleanup();
    this.assertGenerationAllowed(ip);

    const length = randomInt(5, 7); // 5 o 6
    let answer = '';
    for (let i = 0; i < length; i += 1) {
      answer += this.alphabet[randomInt(0, this.alphabet.length)];
    }

    const captchaId = randomUUID();
    this.challenges.set(captchaId, {
      answerHash: this.hashAnswer(captchaId, answer),
      expiresAt: Date.now() + this.ttlMs,
      consumed: false,
      attempts: 0,
    });

    return {
      captchaId,
      image: this.renderSvg(answer),
      expiresInSeconds: Math.floor(this.ttlMs / 1000),
    };
  }

  verify(captchaId: string | undefined, captchaAnswer: string | undefined): void {
    this.cleanup();

    if (!captchaId || !captchaAnswer) {
      throw new BadRequestException('El CAPTCHA es obligatorio.');
    }

    const challenge = this.challenges.get(captchaId);
    if (!challenge || challenge.consumed || challenge.expiresAt <= Date.now()) {
      this.challenges.delete(captchaId);
      throw new BadRequestException('El CAPTCHA expiró o no es válido. Genera uno nuevo.');
    }

    const normalized = captchaAnswer.trim().toUpperCase();
    const expected = challenge.answerHash;
    const actual = this.hashAnswer(captchaId, normalized);

    if (actual !== expected) {
      challenge.attempts += 1;
      if (challenge.attempts >= this.maxAttempts) {
        this.challenges.delete(captchaId);
        throw new BadRequestException('Se superó el número de intentos del CAPTCHA. Genera uno nuevo.');
      }
      this.challenges.set(captchaId, challenge);
      throw new BadRequestException('El CAPTCHA ingresado es incorrecto.');
    }

    challenge.consumed = true;
    this.challenges.delete(captchaId);
  }

  private hashAnswer(captchaId: string, answer: string): string {
    return createHash('sha256').update(`${captchaId}:${answer}`).digest('hex');
  }

  private assertGenerationAllowed(ip?: string) {
    const key = (ip || 'unknown').trim() || 'unknown';
    const now = Date.now();
    const current = this.generationHits.get(key);
    if (!current || current.resetAt <= now) {
      this.generationHits.set(key, { count: 1, resetAt: now + this.generateWindowMs });
      return;
    }
    if (current.count >= this.maxGeneratePerWindow) {
      throw new HttpException('Demasiadas solicitudes de CAPTCHA. Intenta en un momento.', HttpStatus.TOO_MANY_REQUESTS);
    }
    current.count += 1;
    this.generationHits.set(key, current);
  }

  private cleanup() {
    const now = Date.now();
    for (const [id, challenge] of this.challenges.entries()) {
      if (challenge.consumed || challenge.expiresAt <= now) {
        this.challenges.delete(id);
      }
    }
    for (const [ip, hit] of this.generationHits.entries()) {
      if (hit.resetAt <= now) this.generationHits.delete(ip);
    }
  }

  private renderSvg(answer: string): string {
    const width = 220;
    const height = 70;
    const chars = [...answer];
    const startX = 20;
    const gap = (width - 40) / Math.max(chars.length, 1);

    const charNodes = chars
      .map((char, index) => {
        const x = startX + index * gap + randomInt(0, 6);
        const y = 42 + randomInt(-6, 7);
        const rotate = randomInt(-28, 29);
        const fontSize = randomInt(28, 36);
        const colors = ['#1f4e79', '#0f766e', '#7c2d12', '#334155', '#365314'];
        const fill = colors[randomInt(0, colors.length)];
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${fill}" font-size="${fontSize}" font-family="Arial, Helvetica, sans-serif" font-weight="700" transform="rotate(${rotate} ${(x + 8).toFixed(1)} ${(y - 8).toFixed(1)})">${char}</text>`;
      })
      .join('');

    const lines = Array.from({ length: 6 }, () => {
      const x1 = randomInt(0, width);
      const y1 = randomInt(0, height);
      const x2 = randomInt(0, width);
      const y2 = randomInt(0, height);
      const stroke = ['#94a3b8', '#64748b', '#7dd3fc', '#86efac', '#fca5a5'][randomInt(0, 5)];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${(Math.random() * 1.5 + 0.6).toFixed(2)}" stroke-opacity="0.8" />`;
    }).join('');

    const dots = Array.from({ length: 70 }, () => {
      const cx = randomInt(0, width);
      const cy = randomInt(0, height);
      const r = (Math.random() * 1.8 + 0.4).toFixed(2);
      const fill = ['#475569', '#0f766e', '#94a3b8', '#1e293b'][randomInt(0, 4)];
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" fill-opacity="0.45" />`;
    }).join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="CAPTCHA">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f8fafc" />
      <stop offset="100%" stop-color="#e2e8f0" />
    </linearGradient>
    <filter id="noise">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" result="turb" />
      <feDisplacementMap in="SourceGraphic" in2="turb" scale="2" />
    </filter>
  </defs>
  <rect width="100%" height="100%" rx="8" fill="url(#bg)" />
  ${dots}
  ${lines}
  <g filter="url(#noise)">${charNodes}</g>
  <path d="M5 ${randomInt(15, 55)} Q 55 ${randomInt(5, 65)} 110 ${randomInt(10, 60)} T 215 ${randomInt(15, 55)}" fill="none" stroke="#64748b" stroke-width="1.2" stroke-opacity="0.65" />
</svg>`;

    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
}
