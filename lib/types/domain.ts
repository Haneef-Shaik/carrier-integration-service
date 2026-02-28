/**
 * Core domain types for the Carrier Integration Service
 * These types represent the internal, carrier-agnostic data models
 */

export interface Address {
  name?: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface Package {
  length: number;
  width: number;
  height: number;
  weight: number;
  dimensionUnit: 'IN' | 'CM';
  weightUnit: 'LBS' | 'KG';
  description?: string;
}

export enum ServiceLevel {
  GROUND = 'GROUND',
  TWO_DAY = 'TWO_DAY',
  NEXT_DAY = 'NEXT_DAY',
  NEXT_DAY_AM = 'NEXT_DAY_AM',
  THREE_DAY = 'THREE_DAY',
  INTERNATIONAL = 'INTERNATIONAL',
}

export interface RateRequest {
  origin: Address;
  destination: Address;
  packages: Package[];
  serviceLevel?: ServiceLevel;
  shipDate?: Date;
}

export interface Rate {
  carrier: string;
  service: string;
  serviceLevel: ServiceLevel;
  totalCharge: number;
  currency: string;
  transitDays?: number;
  deliveryDate?: Date;
  metadata?: Record<string, any>;
}

export interface RateResponse {
  rates: Rate[];
  requestId?: string;
}

export interface AuthToken {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  expiresAt: Date;
  scope?: string;
}

export enum CarrierType {
  UPS = 'UPS',
  FEDEX = 'FEDEX',
  USPS = 'USPS',
  DHL = 'DHL',
}

export interface CarrierConfig {
  type: CarrierType;
  apiBaseUrl: string;
  clientId: string;
  clientSecret: string;
  timeout?: number;
}
