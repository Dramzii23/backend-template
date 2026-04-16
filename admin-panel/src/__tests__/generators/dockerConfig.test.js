import { describe, it, expect } from 'vitest';
import { generateBackendOnly, generateFullStack } from '../../generators/dockerConfig.js';

const DEFAULT_ENV = {
  PORT: '3000',
  MONGODB_URI: 'mongodb://admin:password@mongodb:27017/mydb?authSource=admin',
  JWT_SECRET: 'test-secret',
  JWT_EXPIRES_IN: '7d',
  CORS_ORIGIN: 'http://localhost:5173',
  LOG_LEVEL: 'info',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX_REQUESTS: '100',
};

// ---------------------------------------------------------------------------
// generateBackendOnly
// ---------------------------------------------------------------------------

describe('generateBackendOnly', () => {
  it('returns exactly 3 files: Dockerfile, docker-compose.yml, .env.example', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    expect(Object.keys(files).sort()).toEqual(
      ['.env.example', 'Dockerfile', 'docker-compose.yml'].sort(),
    );
  });

  it('Dockerfile uses multi-stage build with node:18-alpine', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    const df = files['Dockerfile'];
    expect(df).toContain('FROM node:18-alpine AS builder');
    expect(df).toContain('FROM node:18-alpine');
    expect(df).toContain('HEALTHCHECK');
    expect(df).toContain('CMD ["node", "server.js"]');
  });

  it('docker-compose.yml has exactly 2 services: mongodb and backend', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    const dc = files['docker-compose.yml'];
    expect(dc).toContain('mongodb:');
    expect(dc).toContain('backend:');
    // Should NOT contain frontend
    expect(dc).not.toContain('frontend:');
  });

  it('docker-compose.yml includes health checks for both services', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    const dc = files['docker-compose.yml'];
    // Both services should have healthcheck
    const healthcheckCount = (dc.match(/healthcheck:/g) || []).length;
    expect(healthcheckCount).toBe(2);
  });

  it('docker-compose.yml includes volumes and networks', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    const dc = files['docker-compose.yml'];
    expect(dc).toContain('volumes:');
    expect(dc).toContain('mongodb_data:');
    expect(dc).toContain('networks:');
    expect(dc).toContain('backend-network:');
  });

  it('.env.example contains all 8 env var placeholders', () => {
    const files = generateBackendOnly(DEFAULT_ENV);
    const env = files['.env.example'];
    const keys = [
      'PORT', 'MONGODB_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN',
      'CORS_ORIGIN', 'LOG_LEVEL', 'RATE_LIMIT_WINDOW_MS', 'RATE_LIMIT_MAX_REQUESTS',
    ];
    for (const key of keys) {
      expect(env).toContain(`${key}=`);
    }
  });

  it('uses custom PORT when provided', () => {
    const files = generateBackendOnly({ ...DEFAULT_ENV, PORT: '4000' });
    const dc = files['docker-compose.yml'];
    expect(dc).toContain('"4000:4000"');
  });
});

// ---------------------------------------------------------------------------
// generateFullStack
// ---------------------------------------------------------------------------

describe('generateFullStack', () => {
  const FC = { framework: 'react', projectDir: './frontend', buildCommand: 'npm run build' };

  it('returns exactly 5 files', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    expect(Object.keys(files).sort()).toEqual(
      ['.env.example', 'Dockerfile', 'Dockerfile.frontend', 'docker-compose.yml', 'nginx.conf'].sort(),
    );
  });

  it('docker-compose.yml has exactly 3 services: mongodb, backend, frontend', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const dc = files['docker-compose.yml'];
    expect(dc).toContain('mongodb:');
    expect(dc).toContain('backend:');
    expect(dc).toContain('frontend:');
  });

  it('frontend depends on backend (dependency ordering)', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const dc = files['docker-compose.yml'];
    // frontend section should have depends_on with backend
    const frontendSection = dc.split('# Frontend Service')[1];
    expect(frontendSection).toContain('depends_on:');
    expect(frontendSection).toContain('backend:');
  });

  it('backend depends on mongodb (dependency ordering)', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const dc = files['docker-compose.yml'];
    const backendSection = dc.split('# Backend Service')[1].split('# Frontend Service')[0];
    expect(backendSection).toContain('depends_on:');
    expect(backendSection).toContain('mongodb:');
  });

  it('frontend Dockerfile uses multi-stage build with Node.js + Nginx', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const df = files['Dockerfile.frontend'];
    expect(df).toContain('FROM node:18-alpine AS builder');
    expect(df).toContain('FROM nginx:alpine');
    expect(df).toContain('RUN npm run build');
  });

  it('frontend Dockerfile uses custom build command', () => {
    const files = generateFullStack(DEFAULT_ENV, {
      ...FC,
      buildCommand: 'yarn build',
    });
    const df = files['Dockerfile.frontend'];
    expect(df).toContain('RUN yarn build');
  });

  it('nginx.conf has proxy_pass for /api to backend service', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const nginx = files['nginx.conf'];
    expect(nginx).toContain('location /api');
    expect(nginx).toContain('proxy_pass http://backend:');
  });

  it('nginx.conf has SPA fallback', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const nginx = files['nginx.conf'];
    expect(nginx).toContain('try_files $uri $uri/ /index.html');
  });

  it('.env.example contains all 8 env var placeholders', () => {
    const files = generateFullStack(DEFAULT_ENV, FC);
    const env = files['.env.example'];
    const keys = [
      'PORT', 'MONGODB_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN',
      'CORS_ORIGIN', 'LOG_LEVEL', 'RATE_LIMIT_WINDOW_MS', 'RATE_LIMIT_MAX_REQUESTS',
    ];
    for (const key of keys) {
      expect(env).toContain(`${key}=`);
    }
  });

  it('uses custom projectDir in frontend build context', () => {
    const files = generateFullStack(DEFAULT_ENV, {
      ...FC,
      projectDir: './client',
    });
    const dc = files['docker-compose.yml'];
    expect(dc).toContain('context: ./client');
  });
});
