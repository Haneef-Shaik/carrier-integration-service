/**
 * Zod validation schemas for runtime type checking and input validation
 * These schemas ensure data integrity before making external API calls
 */

import { z } from 'zod';
import { ServiceLevel } from '@/lib/types/domain';

export const AddressSchema = z.object({
  name: z.string().optional(),
  street1: z.string().min(1, 'Street address is required'),
  street2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(2).max(2, 'State must be 2-letter code'),
  postalCode: z.string().min(5, 'Postal code is required'),
  country: z.string().min(2).max(2, 'Country must be 2-letter ISO code'),
  phone: z.string().optional(),
});

export const PackageSchema = z.object({
  length: z.number().positive('Length must be positive'),
  width: z.number().positive('Width must be positive'),
  height: z.number().positive('Height must be positive'),
  weight: z.number().positive('Weight must be positive'),
  dimensionUnit: z.enum(['IN', 'CM']),
  weightUnit: z.enum(['LBS', 'KG']),
  description: z.string().optional(),
});

export const RateRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z.array(PackageSchema).min(1, 'At least one package is required'),
  serviceLevel: z.nativeEnum(ServiceLevel).optional(),
  shipDate: z.coerce.date().optional(),
});

export const RateSchema = z.object({
  carrier: z.string(),
  service: z.string(),
  serviceLevel: z.nativeEnum(ServiceLevel),
  totalCharge: z.number(),
  currency: z.string(),
  transitDays: z.number().optional(),
  deliveryDate: z.coerce.date().optional(),
  metadata: z.record(z.any()).optional(),
});

export const RateResponseSchema = z.object({
  rates: z.array(RateSchema),
  requestId: z.string().optional(),
});

// Type inference from schemas
export type AddressInput = z.infer<typeof AddressSchema>;
export type PackageInput = z.infer<typeof PackageSchema>;
export type RateRequestInput = z.infer<typeof RateRequestSchema>;
