import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class DatabaseService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
      try {
        await this.$connect();
      } catch (err) {
        console.warn('Database connection deferred or failed:', err);
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
