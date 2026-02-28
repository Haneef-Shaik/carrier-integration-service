/**
 * Carrier Factory Implementation
 * Creates carrier instances based on type
 * Implements the Factory pattern for extensibility
 */

import { ICarrier, ICarrierFactory } from './carrier-interface';
import { UPSProvider } from './ups/ups-provider';
import { CarrierType, CarrierConfig } from '@/lib/types/domain';
import { ConfigurationError } from '@/lib/errors/carrier-errors';
import { config } from '@/lib/config/environment';

export class CarrierFactory implements ICarrierFactory {
  private carriers: Map<CarrierType, ICarrier> = new Map();

  createCarrier(type: CarrierType): ICarrier {
    // Return cached instance if exists
    if (this.carriers.has(type)) {
      return this.carriers.get(type)!;
    }

    // Create new carrier instance
    const carrier = this.instantiateCarrier(type);
    this.carriers.set(type, carrier);
    return carrier;
  }

  getSupportedCarriers(): CarrierType[] {
    return [CarrierType.UPS];
    // Future: Add more carriers as they're implemented
    // return [CarrierType.UPS, CarrierType.FEDEX, CarrierType.USPS, CarrierType.DHL];
  }

  /**
   * Clear carrier cache (useful for testing)
   */
  clearCache(): void {
    this.carriers.clear();
  }

  /**
   * Instantiate a carrier based on type
   */
  private instantiateCarrier(type: CarrierType): ICarrier {
    switch (type) {
      case CarrierType.UPS:
        return new UPSProvider(this.getUPSConfig());

      // Future carrier implementations:
      // case CarrierType.FEDEX:
      //   return new FedExProvider(this.getFedExConfig());
      //
      // case CarrierType.USPS:
      //   return new USPSProvider(this.getUSPSConfig());
      //
      // case CarrierType.DHL:
      //   return new DHLProvider(this.getDHLConfig());

      default:
        throw new ConfigurationError(
          `Unsupported carrier type: ${type}. Supported carriers: ${this.getSupportedCarriers().join(', ')}`
        );
    }
  }

  /**
   * Get UPS configuration from environment
   */
  private getUPSConfig(): CarrierConfig {
    return {
      type: CarrierType.UPS,
      apiBaseUrl: config.ups.apiBaseUrl,
      clientId: config.ups.clientId,
      clientSecret: config.ups.oauthUrl, // OAuth URL as secret for AuthManager
      timeout: config.api.timeout,
    };
  }

  // Future: Add configuration methods for other carriers
  // private getFedExConfig(): CarrierConfig { ... }
  // private getUSPSConfig(): CarrierConfig { ... }
  // private getDHLConfig(): CarrierConfig { ... }
}
