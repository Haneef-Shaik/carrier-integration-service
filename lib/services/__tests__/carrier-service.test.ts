/**
 * Unit tests for Carrier Service
 * Tests service layer orchestration and validation
 */

import { CarrierService } from '../carrier-service';
import { CarrierType, RateRequest, ServiceLevel } from '@/lib/types/domain';
import { ValidationError } from '@/lib/errors/carrier-errors';

describe('CarrierService', () => {
  let carrierService: CarrierService;

  const validRateRequest: RateRequest = {
    origin: {
      street1: '123 Main St',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'US',
    },
    destination: {
      street1: '456 Market St',
      city: 'San Francisco',
      state: 'CA',
      postalCode: '94102',
      country: 'US',
    },
    packages: [
      {
        length: 12,
        width: 8,
        height: 6,
        weight: 10,
        dimensionUnit: 'IN',
        weightUnit: 'LBS',
      },
    ],
  };

  beforeEach(() => {
    carrierService = new CarrierService();
    jest.clearAllMocks();
  });

  describe('Validation', () => {
    it('should validate valid rate request', async () => {
      // This will throw if validation fails
      expect(() => {
        (carrierService as any).validateRateRequest(validRateRequest);
      }).not.toThrow();
    });

    it('should reject request with missing origin', () => {
      const invalidRequest = {
        ...validRateRequest,
        origin: undefined,
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with missing destination', () => {
      const invalidRequest = {
        ...validRateRequest,
        destination: undefined,
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with empty packages array', () => {
      const invalidRequest = {
        ...validRateRequest,
        packages: [],
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with invalid state code', () => {
      const invalidRequest = {
        ...validRateRequest,
        origin: {
          ...validRateRequest.origin,
          state: 'NEW YORK', // Should be 2 letters
        },
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with invalid country code', () => {
      const invalidRequest = {
        ...validRateRequest,
        origin: {
          ...validRateRequest.origin,
          country: 'USA', // Should be 2 letters
        },
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with negative weight', () => {
      const invalidRequest = {
        ...validRateRequest,
        packages: [
          {
            ...validRateRequest.packages[0],
            weight: -5,
          },
        ],
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });

    it('should reject request with negative dimensions', () => {
      const invalidRequest = {
        ...validRateRequest,
        packages: [
          {
            ...validRateRequest.packages[0],
            length: -10,
          },
        ],
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });
  });

  describe('getSupportedCarriers', () => {
    it('should return list of supported carriers', () => {
      const carriers = carrierService.getSupportedCarriers();

      expect(Array.isArray(carriers)).toBe(true);
      expect(carriers).toContain(CarrierType.UPS);
    });
  });

  describe('Service Level Validation', () => {
    it('should accept valid service levels', () => {
      const requestWithService = {
        ...validRateRequest,
        serviceLevel: ServiceLevel.GROUND,
      };

      expect(() => {
        (carrierService as any).validateRateRequest(requestWithService);
      }).not.toThrow();
    });

    it('should accept request without service level', () => {
      expect(() => {
        (carrierService as any).validateRateRequest(validRateRequest);
      }).not.toThrow();
    });
  });

  describe('Package Validation', () => {
    it('should accept multiple packages', () => {
      const requestWithMultiplePackages = {
        ...validRateRequest,
        packages: [
          {
            length: 12,
            width: 8,
            height: 6,
            weight: 10,
            dimensionUnit: 'IN' as const,
            weightUnit: 'LBS' as const,
          },
          {
            length: 10,
            width: 10,
            height: 10,
            weight: 15,
            dimensionUnit: 'IN' as const,
            weightUnit: 'LBS' as const,
          },
        ],
      };

      expect(() => {
        (carrierService as any).validateRateRequest(
          requestWithMultiplePackages
        );
      }).not.toThrow();
    });

    it('should accept packages with CM and KG units', () => {
      const requestWithMetric = {
        ...validRateRequest,
        packages: [
          {
            length: 30,
            width: 20,
            height: 15,
            weight: 5,
            dimensionUnit: 'CM' as const,
            weightUnit: 'KG' as const,
          },
        ],
      };

      expect(() => {
        (carrierService as any).validateRateRequest(requestWithMetric);
      }).not.toThrow();
    });
  });

  describe('Address Validation', () => {
    it('should accept addresses with optional fields', () => {
      const requestWithFullAddress = {
        ...validRateRequest,
        origin: {
          ...validRateRequest.origin,
          name: 'John Doe',
          street2: 'Apt 4B',
          phone: '555-1234',
        },
      };

      expect(() => {
        (carrierService as any).validateRateRequest(requestWithFullAddress);
      }).not.toThrow();
    });

    it('should reject address with missing required fields', () => {
      const invalidRequest = {
        ...validRateRequest,
        origin: {
          street1: '123 Main St',
          // Missing city, state, postalCode, country
        },
      };

      expect(() => {
        (carrierService as any).validateRateRequest(invalidRequest);
      }).toThrow(ValidationError);
    });
  });
});
