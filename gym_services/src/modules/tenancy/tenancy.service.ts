import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { Errors } from '@app/common';
import type { GymRole, TenantContextData } from './domain/tenant-context.js';

@Injectable()
export class TenancyService {
  private readonly storage = new AsyncLocalStorage<TenantContextData>();

  run<T>(context: TenantContextData, fn: () => T): T {
    return this.storage.run(context, fn);
  }

  get(): TenantContextData | undefined {
    return this.storage.getStore();
  }

  set(partial: Partial<TenantContextData>): void {
    const store = this.storage.getStore();
    if (store) {
      Object.assign(store, partial);
    }
  }

  getUserId(): string | undefined {
    return this.storage.getStore()?.userId;
  }

  requireUserId(): string {
    const userId = this.getUserId();
    if (!userId) {
      throw Errors.unauthorized('Authenticated user required');
    }
    return userId;
  }

  getGymId(): string | undefined {
    return this.storage.getStore()?.gymId;
  }

  requireGymId(): string {
    const gymId = this.getGymId();
    if (!gymId) {
      throw Errors.forbidden('Active gym context required', 'GYM_CONTEXT_REQUIRED');
    }
    return gymId;
  }

  getRole(): GymRole | undefined {
    return this.storage.getStore()?.role;
  }

  getBranchIds(): string[] {
    return this.storage.getStore()?.branchIds ?? [];
  }
}
