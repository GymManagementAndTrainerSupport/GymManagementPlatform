import { NestFactory } from '@nestjs/core';
import { TenantModule } from './tenant.module.js';

async function bootstrap() {
  const app = await NestFactory.create(TenantModule);
  await app.listen(process.env.port ?? 3000);
}
await bootstrap();
