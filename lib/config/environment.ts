/**
 * Environment configuration management
 * Loads and validates environment variables with proper defaults
 */

import { ConfigurationError } from '@/lib/errors/carrier-errors';

export interface EnvironmentConfig {
  ups: {
    clientId: string;
    clientSecret: string;
    apiBaseUrl: string;
    oauthUrl: string;
  };
  api: {
    timeout: number;
    tokenRefreshBuffer: number;
  };
  nodeEnv: string;
}

function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new ConfigurationError(
      `Missing required environment variable: ${key}`
    );
  }
  return value;
}

function getOptionalEnv(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

export function loadEnvironmentConfig(): EnvironmentConfig {
  return {
    ups: {
      clientId: getOptionalEnv('UPS_CLIENT_ID', 'test_client_id'),
      clientSecret: getOptionalEnv('UPS_CLIENT_SECRET', 'test_client_secret'),
      apiBaseUrl: getOptionalEnv(
        'UPS_API_BASE_URL',
        'https://wwwcie.ups.com/api'
      ),
      oauthUrl: getOptionalEnv(
        'UPS_OAUTH_URL',
        'https://wwwcie.ups.com/security/v1/oauth/token'
      ),
    },
    api: {
      timeout: parseInt(getOptionalEnv('API_TIMEOUT_MS', '30000'), 10),
      tokenRefreshBuffer: parseInt(
        getOptionalEnv('TOKEN_REFRESH_BUFFER_MS', '300000'),
        10
      ),
    },
    nodeEnv: getOptionalEnv('NODE_ENV', 'development'),
  };
}

export const config = loadEnvironmentConfig();
