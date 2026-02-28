/**
 * UPS Carrier Provider Implementation
 * Implements the ICarrier interface for UPS shipping services
 * Handles OAuth authentication, rate requests, and error handling
 */

import axios, { AxiosError } from 'axios';
import { AuthenticatedCarrier } from '../carrier-interface';
import { AuthManager } from '@/lib/auth/auth-manager';
import {
  RateRequest,
  RateResponse,
  CarrierType,
  CarrierConfig,
} from '@/lib/types/domain';
import {
  CarrierAPIError,
  NetworkError,
  TimeoutError,
  MalformedResponseError,
  RateLimitError,
} from '@/lib/errors/carrier-errors';
import {
  mapRateRequestToUPS,
  mapUPSResponseToRateResponse,
} from './mapper';
import { UPSRateResponse, UPSErrorResponse } from './types';

export class UPSProvider extends AuthenticatedCarrier {
  private authManager: AuthManager;
  private readonly ratingEndpoint = '/rating/v1/Shop';

  constructor(config: CarrierConfig) {
    super(config);
    this.authManager = new AuthManager(
      {
        oauthUrl: config.clientSecret, // In reality, would be separate OAuth URL
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        timeout: config.timeout,
      },
      'UPS'
    );
  }

  getType(): CarrierType {
    return CarrierType.UPS;
  }

  /**
   * Get shipping rates from UPS
   */
  async getRates(request: RateRequest): Promise<RateResponse> {
    try {
      const authToken = await this.getAuthToken();
      const upsRequest = mapRateRequestToUPS(request);

      const response = await axios.post<UPSRateResponse>(
        `${this.config.apiBaseUrl}${this.ratingEndpoint}`,
        upsRequest,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
            transId: this.generateTransactionId(),
            transactionSrc: 'cybership-integration',
          },
          timeout: this.config.timeout || 30000,
        }
      );

      // Validate response structure
      if (!response.data?.RateResponse) {
        throw new MalformedResponseError(
          'Invalid response structure from UPS',
          'UPS',
          response.data
        );
      }

      return mapUPSResponseToRateResponse(response.data);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Health check to verify UPS connectivity
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.getAuthToken();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get authentication token from AuthManager
   */
  protected async getAuthToken(): Promise<string> {
    return this.authManager.getAccessToken();
  }

  /**
   * Get token info for monitoring
   */
  getTokenInfo() {
    return this.authManager.getTokenInfo();
  }

  /**
   * Clear cached token (for testing)
   */
  clearToken(): void {
    this.authManager.clearToken();
  }

  /**
   * Generate unique transaction ID for tracking
   */
  private generateTransactionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }

  /**
   * Centralized error handling for UPS API calls
   */
  private handleError(error: any): Error {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<UPSErrorResponse>;

      // Timeout
      if (axiosError.code === 'ECONNABORTED') {
        return new TimeoutError(
          `UPS API request timed out after ${this.config.timeout}ms`,
          'UPS',
          error
        );
      }

      // HTTP Response errors
      if (axiosError.response) {
        const status = axiosError.response.status;
        const data = axiosError.response.data;

        // Rate limiting
        if (status === 429) {
          const retryAfter = axiosError.response.headers['retry-after']
            ? parseInt(axiosError.response.headers['retry-after'], 10)
            : undefined;
          return new RateLimitError(
            'UPS API rate limit exceeded',
            'UPS',
            retryAfter,
            error
          );
        }

        // Extract error message from UPS error response
        let errorMessage = `UPS API error (${status})`;
        if (data?.response?.errors && Array.isArray(data.response.errors)) {
          errorMessage = data.response.errors
            .map((e) => `${e.code}: ${e.message}`)
            .join('; ');
        }

        return new CarrierAPIError(errorMessage, status, 'UPS', error);
      }

      // Network errors
      return new NetworkError(
        'Failed to connect to UPS API',
        'UPS',
        error
      );
    }

    // Re-throw if it's already a CarrierError
    if (error.name && error.name.includes('Error')) {
      return error;
    }

    // Unexpected errors
    return new CarrierAPIError(
      'Unexpected error calling UPS API',
      500,
      'UPS',
      error
    );
  }
}
