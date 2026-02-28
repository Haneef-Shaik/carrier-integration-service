/**
 * Carrier Service - Main orchestration layer
 * Provides high-level API for carrier operations
 * Handles validation, carrier selection, and error handling
 */

import { CarrierFactory } from '@/lib/carriers/carrier-factory';
import { RateRequest, RateResponse, CarrierType } from '@/lib/types/domain';
import { RateRequestSchema } from '@/lib/validation/schemas';
import { ValidationError } from '@/lib/errors/carrier-errors';

export class CarrierService {
  private carrierFactory: CarrierFactory;

  constructor() {
    this.carrierFactory = new CarrierFactory();
  }

  /**
   * Get rates from a specific carrier
   */
  async getRates(
    request: RateRequest,
    carrierType: CarrierType = CarrierType.UPS
  ): Promise<RateResponse> {
    // Validate request
    this.validateRateRequest(request);

    // Get carrier instance
    const carrier = this.carrierFactory.createCarrier(carrierType);

    // Get rates
    return carrier.getRates(request);
  }

  /**
   * Get rates from all supported carriers (rate shopping)
   */
  async getRatesFromAllCarriers(
    request: RateRequest
  ): Promise<Record<string, RateResponse | Error>> {
    // Validate request
    this.validateRateRequest(request);

    const supportedCarriers = this.carrierFactory.getSupportedCarriers();
    const results: Record<string, RateResponse | Error> = {};

    // Fetch rates from all carriers in parallel
    await Promise.allSettled(
      supportedCarriers.map(async (carrierType) => {
        try {
          const carrier = this.carrierFactory.createCarrier(carrierType);
          const response = await carrier.getRates(request);
          results[carrierType] = response;
        } catch (error) {
          results[carrierType] = error as Error;
        }
      })
    );

    return results;
  }

  /**
   * Get best rate across all carriers
   */
  async getBestRate(request: RateRequest): Promise<{
    carrier: CarrierType;
    rate: RateResponse;
  } | null> {
    const allResults = await this.getRatesFromAllCarriers(request);

    let bestCarrier: CarrierType | null = null;
    let bestRate: RateResponse | null = null;
    let lowestPrice = Infinity;

    for (const [carrier, result] of Object.entries(allResults)) {
      if (result instanceof Error) {
        continue;
      }

      const cheapestRate = result.rates.reduce((min, rate) =>
        rate.totalCharge < min.totalCharge ? rate : min
      );

      if (cheapestRate.totalCharge < lowestPrice) {
        lowestPrice = cheapestRate.totalCharge;
        bestCarrier = carrier as CarrierType;
        bestRate = result;
      }
    }

    if (!bestCarrier || !bestRate) {
      return null;
    }

    return {
      carrier: bestCarrier,
      rate: bestRate,
    };
  }

  /**
   * Check health of all carriers
   */
  async healthCheck(): Promise<Record<string, boolean>> {
    const supportedCarriers = this.carrierFactory.getSupportedCarriers();
    const results: Record<string, boolean> = {};

    await Promise.allSettled(
      supportedCarriers.map(async (carrierType) => {
        try {
          const carrier = this.carrierFactory.createCarrier(carrierType);
          results[carrierType] = await carrier.healthCheck();
        } catch (error) {
          results[carrierType] = false;
        }
      })
    );

    return results;
  }

  /**
   * Get supported carriers
   */
  getSupportedCarriers(): CarrierType[] {
    return this.carrierFactory.getSupportedCarriers();
  }

  /**
   * Validate rate request using Zod schema
   */
  private validateRateRequest(request: RateRequest): void {
    try {
      RateRequestSchema.parse(request);
    } catch (error: any) {
      const validationErrors = error.errors?.map((e: any) => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      throw new ValidationError(
        'Invalid rate request',
        validationErrors,
        error
      );
    }
  }
}
