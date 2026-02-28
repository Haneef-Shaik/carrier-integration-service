/**
 * Unit tests for UPS Request/Response Mapper
 * Tests transformation between internal domain models and UPS API format
 */

import {
  mapAddressToUPS,
  mapPackageToUPS,
  mapServiceLevelToUPSCode,
  mapUPSCodeToServiceLevel,
  mapRateRequestToUPS,
  mapUPSRatedShipmentToRate,
  mapUPSResponseToRateResponse,
} from '../mapper';
import { ServiceLevel, RateRequest } from '@/lib/types/domain';

describe('UPS Mapper', () => {
  describe('mapAddressToUPS', () => {
    it('should map address with all fields', () => {
      const address = {
        name: 'John Doe',
        street1: '123 Main St',
        street2: 'Apt 4B',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
        phone: '555-1234',
      };

      const upsAddress = mapAddressToUPS(address);

      expect(upsAddress).toEqual({
        AddressLine: ['123 Main St', 'Apt 4B'],
        City: 'New York',
        StateProvinceCode: 'NY',
        PostalCode: '10001',
        CountryCode: 'US',
      });
    });

    it('should map address without street2', () => {
      const address = {
        street1: '123 Main St',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
      };

      const upsAddress = mapAddressToUPS(address);

      expect(upsAddress.AddressLine).toEqual(['123 Main St']);
    });
  });

  describe('mapPackageToUPS', () => {
    it('should map package with dimensions', () => {
      const pkg = {
        length: 12,
        width: 8,
        height: 6,
        weight: 10,
        dimensionUnit: 'IN' as const,
        weightUnit: 'LBS' as const,
      };

      const upsPackage = mapPackageToUPS(pkg);

      expect(upsPackage).toMatchObject({
        PackagingType: { Code: '02' },
        Dimensions: {
          UnitOfMeasurement: { Code: 'IN' },
          Length: '12.00',
          Width: '8.00',
          Height: '6.00',
        },
        PackageWeight: {
          UnitOfMeasurement: { Code: 'LBS' },
          Weight: '10.00',
        },
      });
    });

    it('should convert KG to KGS for UPS', () => {
      const pkg = {
        length: 12,
        width: 8,
        height: 6,
        weight: 5,
        dimensionUnit: 'CM' as const,
        weightUnit: 'KG' as const,
      };

      const upsPackage = mapPackageToUPS(pkg);

      expect(upsPackage.PackageWeight.UnitOfMeasurement.Code).toBe('KGS');
    });
  });

  describe('ServiceLevel Mapping', () => {
    it('should map service levels to UPS codes', () => {
      expect(mapServiceLevelToUPSCode(ServiceLevel.GROUND)).toBe('03');
      expect(mapServiceLevelToUPSCode(ServiceLevel.TWO_DAY)).toBe('02');
      expect(mapServiceLevelToUPSCode(ServiceLevel.NEXT_DAY)).toBe('01');
      expect(mapServiceLevelToUPSCode(ServiceLevel.NEXT_DAY_AM)).toBe('14');
      expect(mapServiceLevelToUPSCode(ServiceLevel.THREE_DAY)).toBe('12');
    });

    it('should map UPS codes to service levels', () => {
      expect(mapUPSCodeToServiceLevel('03')).toBe(ServiceLevel.GROUND);
      expect(mapUPSCodeToServiceLevel('02')).toBe(ServiceLevel.TWO_DAY);
      expect(mapUPSCodeToServiceLevel('01')).toBe(ServiceLevel.NEXT_DAY);
      expect(mapUPSCodeToServiceLevel('14')).toBe(ServiceLevel.NEXT_DAY_AM);
    });

    it('should default to GROUND for unknown codes', () => {
      expect(mapUPSCodeToServiceLevel('99')).toBe(ServiceLevel.GROUND);
    });
  });

  describe('mapRateRequestToUPS', () => {
    it('should map complete rate request', () => {
      const request: RateRequest = {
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
        serviceLevel: ServiceLevel.GROUND,
      };

      const upsRequest = mapRateRequestToUPS(request);

      expect(upsRequest.RateRequest.Shipment.Shipper.Address.City).toBe(
        'New York'
      );
      expect(upsRequest.RateRequest.Shipment.ShipTo.Address.City).toBe(
        'San Francisco'
      );
      expect(upsRequest.RateRequest.Shipment.Service?.Code).toBe('03');
    });

    it('should handle multiple packages', () => {
      const request: RateRequest = {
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
          {
            length: 10,
            width: 10,
            height: 10,
            weight: 15,
            dimensionUnit: 'IN',
            weightUnit: 'LBS',
          },
        ],
      };

      const upsRequest = mapRateRequestToUPS(request);

      expect(Array.isArray(upsRequest.RateRequest.Shipment.Package)).toBe(true);
      expect(upsRequest.RateRequest.Shipment.Package).toHaveLength(2);
    });
  });

  describe('mapUPSRatedShipmentToRate', () => {
    it('should map UPS rated shipment to Rate', () => {
      const ratedShipment = {
        Service: {
          Code: '03',
          Description: 'UPS Ground',
        },
        TotalCharges: {
          MonetaryValue: '25.50',
          CurrencyCode: 'USD',
        },
        TransportationCharges: {
          MonetaryValue: '20.00',
          CurrencyCode: 'USD',
        },
        GuaranteedDelivery: {
          BusinessDaysInTransit: '3',
        },
      };

      const rate = mapUPSRatedShipmentToRate(ratedShipment as any);

      expect(rate).toMatchObject({
        carrier: 'UPS',
        service: 'UPS Ground',
        serviceLevel: ServiceLevel.GROUND,
        totalCharge: 25.5,
        currency: 'USD',
        transitDays: 3,
      });
    });
  });

  describe('mapUPSResponseToRateResponse', () => {
    it('should map UPS response with single rate', () => {
      const upsResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success',
            },
          },
          RatedShipment: {
            Service: {
              Code: '03',
            },
            TotalCharges: {
              MonetaryValue: '25.50',
              CurrencyCode: 'USD',
            },
            TransportationCharges: {
              MonetaryValue: '20.00',
              CurrencyCode: 'USD',
            },
          },
        },
      };

      const response = mapUPSResponseToRateResponse(upsResponse as any);

      expect(response.rates).toHaveLength(1);
      expect(response.rates[0].totalCharge).toBe(25.5);
    });

    it('should map UPS response with multiple rates', () => {
      const upsResponse = {
        RateResponse: {
          Response: {
            ResponseStatus: {
              Code: '1',
              Description: 'Success',
            },
          },
          RatedShipment: [
            {
              Service: { Code: '03' },
              TotalCharges: {
                MonetaryValue: '25.50',
                CurrencyCode: 'USD',
              },
              TransportationCharges: {
                MonetaryValue: '20.00',
                CurrencyCode: 'USD',
              },
            },
            {
              Service: { Code: '02' },
              TotalCharges: {
                MonetaryValue: '45.00',
                CurrencyCode: 'USD',
              },
              TransportationCharges: {
                MonetaryValue: '40.00',
                CurrencyCode: 'USD',
              },
            },
          ],
        },
      };

      const response = mapUPSResponseToRateResponse(upsResponse as any);

      expect(response.rates).toHaveLength(2);
      expect(response.rates[0].serviceLevel).toBe(ServiceLevel.GROUND);
      expect(response.rates[1].serviceLevel).toBe(ServiceLevel.TWO_DAY);
    });
  });
});
