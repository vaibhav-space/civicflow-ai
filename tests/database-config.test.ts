import { describe, expect, it } from 'vitest';
import { resolveDatabaseConfig } from '../server/config';

describe('database runtime configuration', () => {
  it('fails before opening a pool when production DATABASE_URL is missing', () => {
    expect(() => resolveDatabaseConfig({ NODE_ENV: 'production' })).toThrow(
      'DATABASE_URL is required in production',
    );
    expect(() => resolveDatabaseConfig({ NODE_ENV: 'production', DATABASE_URL: ' ' })).toThrow(
      'DATABASE_URL is required in production',
    );
  });
  it('keeps local development fallback', () => {
    const config = resolveDatabaseConfig({ NODE_ENV: 'development' });
    expect(config.host).toBe('localhost');
    expect(config.port).toBe('5432');
    expect(config.database).toBe('varasat');
  });
  it('extracts only the safe connection endpoint fields from a configured URI', () => {
    const config = resolveDatabaseConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://demo:fake-test-pass@db.example:6543/training?sslmode=disable',
    });
    expect({ host: config.host, port: config.port, database: config.database }).toEqual({
      host: 'db.example',
      port: '6543',
      database: 'training',
    });
  });
  it('rejects malformed or non-PostgreSQL connection URLs without echoing them', () => {
    expect(() =>
      resolveDatabaseConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'https://example.test/private-test-password',
      }),
    ).toThrow('DATABASE_URL must be a valid PostgreSQL connection URI.');
    expect(() =>
      resolveDatabaseConfig({ NODE_ENV: 'production', DATABASE_URL: 'not-a-uri' }),
    ).toThrow('DATABASE_URL must be a valid PostgreSQL connection URI.');
  });
});
