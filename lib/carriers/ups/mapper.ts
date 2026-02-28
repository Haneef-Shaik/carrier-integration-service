/**
 * UPS Request/Response Mapper
 * Transforms internal domain models to/from UPS API format
 * Maintains clear separation between internal and external representations
 */

import {
  Address,
  Package,
  RateRequest,
  Rate,
  RateResponse,
  ServiceLevel,
} from '@/lib/types/domain';
import {
  UPSAddress,
  UPSPackage,
  UPSRateRequest,
  UPSRateResponse,
  UPSRatedShipment,
  UPS_SERVICE_CODES,
} from './types';

/**
 * Map internal Address to UPS Address format
 */
export function mapAddressToUPS(address: Address): UPSAddress {
  const addressLines: string[] = [address.street1];
  if (address.street2) {
    addressLines.push(address.street2);
  }

  return {
    AddressLine: addressLines,
    City: address.city,
    StateProvinceCode: address.state,
    PostalCode: address.postalCode,
    CountryCode: address.country,
  };
}

/**
 * Map internal Package to UPS Package format
 */
export function mapPackageToUPS(pkg: Package): UPSPackage {
  const upsPackage: UPSPackage = {
    PackagingType: {
      Code: '02', // Customer Supplied Package
    },
    PackageWeight: {
      UnitOfMeasurement: {
        Code: pkg.weightUnit === 'LBS' ? 'LBS' : 'KGS',
      },
      Weight: pkg.weight.toFixed(2),
    },
  };

  // Only include dimensions if all are provided
  if (pkg.length && pkg.width && pkg.height) {
    upsPackage.Dimensions = {
      UnitOfMeasurement: {
        Code: pkg.dimensionUnit,
      },
      Length: pkg.length.toFixed(2),
      Width: pkg.width.toFixed(2),
      Height: pkg.height.toFixed(2),
    };
  }

  return upsPackage;
}

/**
 * Map ServiceLevel to UPS Service Code
 */
export function mapServiceLevelToUPSCode(
  serviceLevel?: ServiceLevel
): string | undefined {
  if (!serviceLevel) {
    return undefined;
  }

  const mapping: Record<ServiceLevel, string> = {
    [ServiceLevel.GROUND]: '03',
    [ServiceLevel.TWO_DAY]: '02',
    [ServiceLevel.NEXT_DAY]: '01',
    [ServiceLevel.NEXT_DAY_AM]: '14',
    [ServiceLevel.THREE_DAY]: '12',
    [ServiceLevel.INTERNATIONAL]: '07',
  };

  return mapping[serviceLevel];
}

/**
 * Map UPS Service Code to internal ServiceLevel
 */
export function mapUPSCodeToServiceLevel(code: string): ServiceLevel {
  const mapping: Record<string, ServiceLevel> = {
    '01': ServiceLevel.NEXT_DAY,
    '13': ServiceLevel.NEXT_DAY,
    '14': ServiceLevel.NEXT_DAY_AM,
    '02': ServiceLevel.TWO_DAY,
    '59': ServiceLevel.TWO_DAY,
    '03': ServiceLevel.GROUND,
    '12': ServiceLevel.THREE_DAY,
    '07': ServiceLevel.INTERNATIONAL,
    '08': ServiceLevel.INTERNATIONAL,
    '11': ServiceLevel.INTERNATIONAL,
    '54': ServiceLevel.INTERNATIONAL,
    '65': ServiceLevel.INTERNATIONAL,
  };

  return mapping[code] || ServiceLevel.GROUND;
}

/**
 * Map internal RateRequest to UPS API format
 */
export function mapRateRequestToUPS(request: RateRequest): UPSRateRequest {
  const packages = request.packages.map(mapPackageToUPS);

  const upsRequest: UPSRateRequest = {
    RateRequest: {
      Request: {
        TransactionReference: {
          CustomerContext: 'Rating Request',
        },
      },
      Shipment: {
        Shipper: {
          Address: mapAddressToUPS(request.origin),
        },
        ShipTo: {
          Address: mapAddressToUPS(request.destination),
        },
        ShipFrom: {
          Address: mapAddressToUPS(request.origin),
        },
        Package: packages.length === 1 ? packages[0] : packages,
      },
    },
  };

  // Add service code if specific service level is requested
  if (request.serviceLevel) {
    const serviceCode = mapServiceLevelToUPSCode(request.serviceLevel);
    if (serviceCode) {
      upsRequest.RateRequest.Shipment.Service = {
        Code: serviceCode,
      };
    }
  }

  return upsRequest;
}

/**
 * Map UPS RatedShipment to internal Rate
 */
export function mapUPSRatedShipmentToRate(
  ratedShipment: UPSRatedShipment
): Rate {
  const serviceCode = ratedShipment.Service.Code;
  const serviceName =
    UPS_SERVICE_CODES[serviceCode] || ratedShipment.Service.Description || 'Unknown Service';

  const transitDays = ratedShipment.GuaranteedDelivery?.BusinessDaysInTransit
    ? parseInt(ratedShipment.GuaranteedDelivery.BusinessDaysInTransit, 10)
    : ratedShipment.TimeInTransit?.ServiceSummary.EstimatedArrival
        .BusinessDaysInTransit
    ? parseInt(
        ratedShipment.TimeInTransit.ServiceSummary.EstimatedArrival
          .BusinessDaysInTransit,
        10
      )
    : undefined;

  let deliveryDate: Date | undefined;
  if (ratedShipment.TimeInTransit?.ServiceSummary.EstimatedArrival.Arrival) {
    const arrival =
      ratedShipment.TimeInTransit.ServiceSummary.EstimatedArrival.Arrival;
    deliveryDate = new Date(arrival.Date);
  }

  return {
    carrier: 'UPS',
    service: serviceName,
    serviceLevel: mapUPSCodeToServiceLevel(serviceCode),
    totalCharge: parseFloat(ratedShipment.TotalCharges.MonetaryValue),
    currency: ratedShipment.TotalCharges.CurrencyCode,
    transitDays,
    deliveryDate,
    metadata: {
      serviceCode,
      transportationCharges:
        ratedShipment.TransportationCharges.MonetaryValue,
      serviceOptionsCharges: ratedShipment.ServiceOptionsCharges
        ?.MonetaryValue,
      alerts: ratedShipment.RatedShipmentAlert,
    },
  };
}

/**
 * Map UPS RateResponse to internal RateResponse
 */
export function mapUPSResponseToRateResponse(
  upsResponse: UPSRateResponse
): RateResponse {
  const ratedShipments = Array.isArray(
    upsResponse.RateResponse.RatedShipment
  )
    ? upsResponse.RateResponse.RatedShipment
    : [upsResponse.RateResponse.RatedShipment];

  const rates = ratedShipments.map(mapUPSRatedShipmentToRate);

  return {
    rates,
    requestId:
      upsResponse.RateResponse.Response.TransactionReference?.CustomerContext,
  };
}
