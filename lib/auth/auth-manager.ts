/**
 * OAuth 2.0 Authentication Manager
 * Handles token acquisition, caching, and automatic refresh
 * Implements the OAuth 2.0 client-credentials flow
 */

import axios, { AxiosError } from 'axios';
import {
  AuthenticationError,
  NetworkError,
  TimeoutError,
  MalformedResponseError,
} from '@/lib/errors/carrier-errors';
import { AuthToken } from '@/lib/types/domain';

export interface AuthConfig {
  oauthUrl: string;
  clientId: string;
  clientSecret: string;
  timeout?: number;
  tokenRefreshBuffer?: number; // Refresh token N ms before expiry
}

export class AuthManager {
  private config: AuthConfig;
  private token: AuthToken | null = null;
  private tokenPromise: Promise<AuthToken> | null = null;
  private carrierName: string;

  constructor(config: AuthConfig, carrierName: string = 'Unknown') {
    this.config = {
      timeout: 30000,
      tokenRefreshBuffer: 300000, // 5 minutes
      ...config,
    };
    this.carrierName = carrierName;
  }

  /**
   * Get a valid access token, acquiring or refreshing as needed
   */
  async getAccessToken(): Promise<string> {
    // If we have a valid token, return it
    if (this.token && this.isTokenValid(this.token)) {
      return this.token.accessToken;
    }

    // If a token acquisition is in progress, wait for it
    if (this.tokenPromise) {
      const token = await this.tokenPromise;
      return token.accessToken;
    }

    // Acquire a new token
    this.tokenPromise = this.acquireToken();

    try {
      this.token = await this.tokenPromise;
      return this.token.accessToken;
    } finally {
      this.tokenPromise = null;
    }
  }

  /**
   * Check if a token is still valid (not expired)
   */
  private isTokenValid(token: AuthToken): boolean {
    const now = new Date();
    const expiryWithBuffer = new Date(
      token.expiresAt.getTime() - (this.config.tokenRefreshBuffer || 0)
    );
    return now < expiryWithBuffer;
  }

  /**
   * Acquire a new OAuth token using client credentials flow
   */
  private async acquireToken(): Promise<AuthToken> {
    try {
      const response = await axios.post(
        this.config.oauthUrl,
        new URLSearchParams({
          grant_type: 'client_credentials',
        }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${Buffer.from(
              `${this.config.clientId}:${this.config.clientSecret}`
            ).toString('base64')}`,
          },
          timeout: this.config.timeout,
        }
      );

      const data = response.data;

      if (!data.access_token || !data.expires_in) {
        throw new MalformedResponseError(
          'OAuth response missing required fields',
          this.carrierName,
          data
        );
      }

      const expiresAt = new Date(Date.now() + data.expires_in * 1000);

      return {
        accessToken: data.access_token,
        tokenType: data.token_type || 'Bearer',
        expiresIn: data.expires_in,
        expiresAt,
        scope: data.scope,
      };
    } catch (error) {
      // Re-throw if it's already a CarrierError (e.g., MalformedResponseError)
      if (error instanceof MalformedResponseError ||
          error instanceof TimeoutError ||
          error instanceof NetworkError ||
          error instanceof AuthenticationError) {
        throw error;
      }

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;

        if (axiosError.code === 'ECONNABORTED') {
          throw new TimeoutError(
            `OAuth token request timed out after ${this.config.timeout}ms`,
            this.carrierName,
            error
          );
        }

        if (axiosError.response) {
          const status = axiosError.response.status;
          const message =
            typeof axiosError.response.data === 'object' &&
            axiosError.response.data !== null &&
            'error_description' in axiosError.response.data
              ? (axiosError.response.data as any).error_description
              : `OAuth authentication failed with status ${status}`;

          throw new AuthenticationError(message, this.carrierName, error);
        }

        throw new NetworkError(
          'Failed to connect to OAuth server',
          this.carrierName,
          error
        );
      }

      throw new AuthenticationError(
        'Unexpected error during authentication',
        this.carrierName,
        error
      );
    }
  }

  /**
   * Clear cached token (useful for testing or forcing refresh)
   */
  clearToken(): void {
    this.token = null;
    this.tokenPromise = null;
  }

  /**
   * Get token info (for monitoring/debugging)
   */
  getTokenInfo(): {
    hasToken: boolean;
    isValid: boolean;
    expiresAt?: Date;
  } | null {
    if (!this.token) {
      return { hasToken: false, isValid: false };
    }

    return {
      hasToken: true,
      isValid: this.isTokenValid(this.token),
      expiresAt: this.token.expiresAt,
    };
  }
}
