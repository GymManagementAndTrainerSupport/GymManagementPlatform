import { Injectable } from '@nestjs/common';
import { EnvConfig, validateEnv } from './env.schema.js';

@Injectable()
export class ConfigService {
  private readonly config: EnvConfig;

  constructor(rawEnv: Record<string, unknown> = process.env) {
    this.config = validateEnv(rawEnv);
  }

  get all(): EnvConfig {
    return this.config;
  }

  get<K extends keyof EnvConfig>(key: K): EnvConfig[K] {
    return this.config[key];
  }

  get isProduction(): boolean {
    return this.config.NODE_ENV === 'production';
  }

  get isTest(): boolean {
    return this.config.NODE_ENV === 'test';
  }
}
