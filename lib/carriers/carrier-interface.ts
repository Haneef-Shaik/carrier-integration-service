/**
 * Abstract Carrier Interface
 * This interface defines the contract that all carrier implementations must follow
 * Supporting extensibility for future carriers (FedEx, USPS, DHL)
 */

import {
  RateRequest,
  RateResponse,
  CarrierType,
  CarrierConfig,
} from '@/lib/types/domain';

/**
 * Base interface for all carrier operations
 */
export interface ICarrier {
  /**
   * Get the carrier type
   */
  getType(): CarrierType;

  /**
   * Get shipping rates for a given request
   */
  getRates(request: RateRequest): Promise<RateResponse>;

  /**
   * Health check to verify carrier connectivity and authentication
   */
  healthCheck(): Promise<boolean>;
}

/**
 * Abstract base class for carriers that require OAuth authentication
 * Provides common functionality for token management
 */
export abstract class AuthenticatedCarrier implements ICarrier {
  protected config: CarrierConfig;

  constructor(config: CarrierConfig) {
    this.config = config;
  }

  abstract getType(): CarrierType;
  abstract getRates(request: RateRequest): Promise<RateResponse>;
  abstract healthCheck(): Promise<boolean>;

  /**
   * Get valid authentication token
   * Subclasses should implement token acquisition and caching
   */
  protected abstract getAuthToken(): Promise<string>;
}

/**
 * Carrier Factory for creating carrier instances
 * Implements the Factory pattern for carrier instantiation
 */
export interface ICarrierFactory {
  createCarrier(type: CarrierType): ICarrier;
  getSupportedCarriers(): CarrierType[];
}
