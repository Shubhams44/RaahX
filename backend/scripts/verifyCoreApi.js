import assert from 'node:assert/strict';
import http from 'node:http';
import { z } from 'zod';
import createApp from '../app.js';
import validateRequest from '../middleware/validateMiddleware.js';
import { notFoundHandler, globalErrorHandler } from '../middleware/errorMiddleware.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';

/**
 * Verifies Phase 4 Express core middleware pipeline using an ephemeral local HTTP server:
 * - /api root manifest + Helmet headers + RateLimit headers
 * - /api/health returns 503 when DB is disconnected (no fake success)
 * - Unknown routes return standardized 404 JSON
 * - Zod validation middleware formats field-level 400 errors cleanly
 * - Pagination utility bounds invalid limits/pages safely
 */
const runCoreVerification = async () => {
  const app = createApp();

  const probeSchema = z.object({
    email: z.string().email('Valid email required'),
    cgpa: z.number().min(0).max(10)
  });

  // Test pagination helper directly
  const p = parsePagination({ page: '-5', limit: '999', sortBy: 'injectedField', sortOrder: 'asc' }, ['createdAt']);
  assert.equal(p.page, 1);
  assert.equal(p.limit, 100);
  assert.deepEqual(p.sort, { createdAt: 1 });
  const meta = buildPaginationMeta(25, 2, 10);
  assert.equal(meta.totalPages, 3);
  assert.equal(meta.hasNextPage, true);
  assert.equal(meta.hasPrevPage, true);

  // Test Zod validateRequest middleware directly
  let capturedErr = null;
  const fakeReq = { body: { email: 'not-an-email', cgpa: 15 } };
  validateRequest(probeSchema)(fakeReq, {}, (err) => {
    capturedErr = err;
  });
  assert.equal(capturedErr?.statusCode, 400);
  assert.equal(capturedErr?.errors?.length, 2);

  // Start ephemeral HTTP server on random available port to test Express stack
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const apiRes = await fetch(`${baseUrl}/api`);
    const apiBody = await apiRes.json();
    assert.equal(apiRes.status, 200);
    assert.equal(apiBody.success, true);
    assert.ok(apiRes.headers.get('x-content-type-options') === 'nosniff', 'Helmet headers missing');
    assert.ok(apiRes.headers.get('ratelimit-limit'), 'RateLimit headers missing');

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 503);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.database.status, 'disconnected');

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    assert.equal(notFoundRes.status, 404);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundBody.success, false);

    // Ensure globalErrorHandler formats 400 ApiError cleanly
    let formattedJson = null;
    const mockRes = {
      status(code) {
        this.code = code;
        return this;
      },
      json(payload) {
        formattedJson = payload;
        return this;
      }
    };
    globalErrorHandler(capturedErr, {}, mockRes, () => {});
    assert.equal(mockRes.code, 400);
    assert.equal(formattedJson.success, false);
    assert.equal(formattedJson.errors.length, 2);

    void notFoundHandler;
    console.log('[Core API] Verified Express app, Helmet, RateLimit, /api/health, 404 handler, Zod validator, and pagination.');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

runCoreVerification().catch((err) => {
  console.error('[Core API Verification Failed]', err);
  process.exit(1);
});
