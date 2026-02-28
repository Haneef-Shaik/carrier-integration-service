/**
 * UPS API-specific types
 * These types represent the external UPS API structure
 * Kept separate from internal domain models for clear boundary
 */

export interface UPSAddress {
  AddressLine?: string[];
  City: string;
  StateProvinceCode: string;
  PostalCode: string;
  CountryCode: string;
}

export interface UPSPackageDimensions {
  UnitOfMeasurement: {
    Code: string; // "IN" or "CM"
  };
  Length: string;
  Width: string;
  Height: string;
}

export interface UPSPackageWeight {
  UnitOfMeasurement: {
    Code: string; // "LBS" or "KGS"
  };
  Weight: string;
}

export interface UPSPackage {
  PackagingType: {
    Code: string;
  };
  Dimensions?: UPSPackageDimensions;
  PackageWeight: UPSPackageWeight;
}

export interface UPSShipment {
  Shipper: {
    Address: UPSAddress;
  };
  ShipTo: {
    Address: UPSAddress;
  };
  ShipFrom: {
    Address: UPSAddress;
  };
  Service?: {
    Code: string;
  };
  Package: UPSPackage | UPSPackage[];
}

export interface UPSRateRequest {
  RateRequest: {
    Request: {
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    Shipment: UPSShipment;
  };
}

export interface UPSRatedPackage {
  TransportationCharges: {
    MonetaryValue: string;
    CurrencyCode: string;
  };
  ServiceOptionsCharges?: {
    MonetaryValue: string;
  };
  TotalCharges: {
    MonetaryValue: string;
    CurrencyCode: string;
  };
}

export interface UPSRatedShipment {
  Service: {
    Code: string;
    Description?: string;
  };
  RatedShipmentAlert?: Array<{
    Code: string;
    Description: string;
  }>;
  BillingWeight?: {
    UnitOfMeasurement: {
      Code: string;
    };
    Weight: string;
  };
  TransportationCharges: {
    MonetaryValue: string;
    CurrencyCode: string;
  };
  ServiceOptionsCharges?: {
    MonetaryValue: string;
  };
  TotalCharges: {
    MonetaryValue: string;
    CurrencyCode: string;
  };
  GuaranteedDelivery?: {
    BusinessDaysInTransit: string;
  };
  RatedPackage: UPSRatedPackage | UPSRatedPackage[];
  TimeInTransit?: {
    ServiceSummary: {
      Service: {
        Description: string;
      };
      EstimatedArrival: {
        Arrival: {
          Date: string;
          Time: string;
        };
        BusinessDaysInTransit: string;
      };
    };
  };
}

export interface UPSRateResponse {
  RateResponse: {
    Response: {
      ResponseStatus: {
        Code: string;
        Description: string;
      };
      Alert?: Array<{
        Code: string;
        Description: string;
      }>;
      TransactionReference?: {
        CustomerContext?: string;
      };
    };
    RatedShipment: UPSRatedShipment | UPSRatedShipment[];
  };
}

export interface UPSErrorResponse {
  response?: {
    errors: Array<{
      code: string;
      message: string;
    }>;
  };
}

// Service code mappings
export const UPS_SERVICE_CODES: Record<string, string> = {
  '01': 'UPS Next Day Air',
  '02': 'UPS 2nd Day Air',
  '03': 'UPS Ground',
  '07': 'UPS Worldwide Express',
  '08': 'UPS Worldwide Expedited',
  '11': 'UPS Standard',
  '12': 'UPS 3 Day Select',
  '13': 'UPS Next Day Air Saver',
  '14': 'UPS Next Day Air Early',
  '54': 'UPS Worldwide Express Plus',
  '59': 'UPS 2nd Day Air A.M.',
  '65': 'UPS Worldwide Saver',
};
