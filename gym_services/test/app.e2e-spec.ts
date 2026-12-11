import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Controller, Get, INestApplication, Inject } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { TenancyService } from './../src/modules/tenancy/index.js';
import { JwtTokenService, Roles } from './../src/modules/auth/index.js';
import { AppModule } from './../src/app.module.js';
import { configureApp, setupSwagger } from './../src/app.setup.js';

class TestProtectedController {
  constructor(private readonly tenancy: TenancyService) {}

  getMe() {
    const ctx = this.tenancy.get();
    return {
      user: {
        userId: ctx?.userId,
        gymId: ctx?.gymId,
        role: ctx?.role,
        branchIds: ctx?.branchIds,
      },
      gymId: ctx?.gymId,
    };
  }

  adminOnly() {
    return { ok: true };
  }
}

Controller('test-protected')(TestProtectedController);
Inject(TenancyService)(TestProtectedController, undefined, 0);
Get('me')(
  TestProtectedController.prototype,
  'getMe',
  Object.getOwnPropertyDescriptor(TestProtectedController.prototype, 'getMe')!,
);
Get('admin-only')(
  TestProtectedController.prototype,
  'adminOnly',
  Object.getOwnPropertyDescriptor(TestProtectedController.prototype, 'adminOnly')!,
);
Roles('ADMIN')(
  TestProtectedController.prototype,
  'adminOnly',
  Object.getOwnPropertyDescriptor(TestProtectedController.prototype, 'adminOnly')!,
);

describe('Platform Shared Core (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtTokenService;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestProtectedController],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    setupSwagger(app);
    await app.init();

    jwtService = app.get(JwtTokenService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('serves health and public module status under /api/v1', async () => {
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');

    await request(app.getHttpServer())
      .get('/api/v1/account/status')
      .expect(200)
      .expect({ module: 'account', status: 'ready' });

    await request(app.getHttpServer())
      .get('/api/v1/gym/status')
      .expect(200)
      .expect({ module: 'gym', status: 'ready' });
  });

  it('serves Swagger UI at /docs and Zod-generated schemas at /openapi.json', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);

    const res = await request(app.getHttpServer()).get('/openapi.json').expect(200);
    expect(res.body.openapi).toBeDefined();
    expect(res.body.components?.securitySchemes?.bearer).toBeDefined();
    expect(res.body.paths['/api/v1/account/status']).toBeDefined();
    expect(res.body.paths['/api/v1/gym/status']).toBeDefined();
    expect(res.body.components?.schemas?.ProblemDetailsDto).toBeDefined();
    expect(res.body.components?.schemas?.ModuleStatusDto).toBeDefined();
  });

  it('returns RFC 9457 problem+json with correlationId on 404 and 401', async () => {
    const notFound = await request(app.getHttpServer())
      .get('/api/v1/nonexistent')
      .set('x-correlation-id', 'trace-404')
      .expect(404);

    expect(notFound.headers['content-type']).toContain('application/problem+json');
    expect(notFound.headers['x-correlation-id']).toBe('trace-404');
    expect(notFound.body).toMatchObject({
      status: 404,
      correlationId: 'trace-404',
      instance: '/api/v1/nonexistent',
    });

    const unauth = await request(app.getHttpServer())
      .get('/api/v1/test-protected/me')
      .set('x-correlation-id', 'trace-401')
      .expect(401);

    expect(unauth.headers['content-type']).toContain('application/problem+json');
    expect(unauth.body).toMatchObject({
      status: 401,
      code: 'MISSING_TOKEN',
      correlationId: 'trace-401',
    });
  });

  it('enforces RS256 JWT authentication and @Roles() authorization', async () => {
    const ownerToken = await jwtService.signAccessToken({
      sub: 'user-1',
      gymId: 'gym-1',
      role: 'OWNER',
      branchIds: ['b-1'],
    });

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/test-protected/me')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(meRes.body).toEqual({
      user: {
        userId: 'user-1',
        gymId: 'gym-1',
        role: 'OWNER',
        branchIds: ['b-1'],
      },
      gymId: 'gym-1',
    });

    const forbidden = await request(app.getHttpServer())
      .get('/api/v1/test-protected/admin-only')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(403);

    expect(forbidden.headers['content-type']).toContain('application/problem+json');
    expect(forbidden.body.code).toBe('INSUFFICIENT_ROLE');

    const adminToken = await jwtService.signAccessToken({
      sub: 'admin-1',
      role: 'ADMIN',
    });

    await request(app.getHttpServer())
      .get('/api/v1/test-protected/admin-only')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect({ ok: true });
  });
});
