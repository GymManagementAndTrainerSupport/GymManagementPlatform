import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  generateKeyPair,
  importPKCS8,
  importSPKI,
  jwtVerify,
  SignJWT,
} from 'jose';
import { Errors } from '@app/common';
import { ConfigService } from '@app/config';
import type { AccessTokenPayload } from '../domain/token.js';

@Injectable()
export class JwtTokenService implements OnModuleInit {
  private privateKey!: CryptoKey;
  private publicKey!: CryptoKey;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    await this.ensureKeys();
  }

  private async ensureKeys(): Promise<void> {
    if (this.privateKey && this.publicKey) return;

    const privPem = this.config.get('JWT_PRIVATE_KEY');
    const pubPem = this.config.get('JWT_PUBLIC_KEY');

    if (privPem && pubPem) {
      this.privateKey = await importPKCS8(privPem.replace(/\\n/g, '\n'), 'RS256');
      this.publicKey = await importSPKI(pubPem.replace(/\\n/g, '\n'), 'RS256');
      return;
    }

    if (this.config.isProduction) {
      throw new Error('JWT_PRIVATE_KEY and JWT_PUBLIC_KEY are required in production');
    }

    // Ephemeral RS256 keypair for local development and unit tests
    const pair = await generateKeyPair('RS256');
    this.privateKey = pair.privateKey;
    this.publicKey = pair.publicKey;
  }

  async signAccessToken(
    payload: Omit<AccessTokenPayload, 'type'>,
  ): Promise<string> {
    await this.ensureKeys();
    const ttl = this.config.get('JWT_ACCESS_TTL_SECONDS');

    return await new SignJWT({
      gymId: payload.gymId,
      role: payload.role,
      branchIds: payload.branchIds,
      type: 'access',
    })
      .setProtectedHeader({ alg: 'RS256' })
      .setSubject(payload.sub)
      .setIssuedAt()
      .setExpirationTime(`${ttl}s`)
      .sign(this.privateKey);
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    await this.ensureKeys();
    try {
      const { payload } = await jwtVerify(token, this.publicKey, {
        algorithms: ['RS256'],
      });
      if (!payload.sub || payload.type !== 'access') {
        throw Errors.unauthorized('Invalid access token', 'INVALID_TOKEN');
      }
      return {
        sub: payload.sub,
        gymId: payload.gymId as string | undefined,
        role: payload.role as AccessTokenPayload['role'],
        branchIds: payload.branchIds as string[] | undefined,
        type: 'access',
      };
    } catch {
      throw Errors.unauthorized('Invalid or expired access token', 'INVALID_TOKEN');
    }
  }
}
