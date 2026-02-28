/**
 * Mock data for demo mode
 * Used when UPS credentials are not configured
 */

import { RateResponse, CarrierType, ServiceLevel } from '../types/domain';

export const DEMO_MODE_ENABLED =
  process.env.UPS_CLIENT_ID === 'your_ups_client_id_here' ||
  !process.env.UPS_CLIENT_ID ||
  process.env.DEMO_MODE === 'true';

/**
 * Generate realistic mock rate data for demo purposes
 */
export function generateMockRates(): RateResponse {
  return {
    rates: [
      {
        carrier: CarrierType.UPS,
        service: 'UPS Ground',
        serviceLevel: ServiceLevel.GROUND,
        totalCharge: 12.45,
        currency: 'USD',
        transitDays: 3,
        metadata: {
          guaranteedDelivery: false,
          pickupDate: new Date().toISOString(),
        },
      },
      {
        carrier: CarrierType.UPS,
        service: 'UPS 3 Day Select',
        serviceLevel: ServiceLevel.THREE_DAY,
        totalCharge: 18.90,
        currency: 'USD',
        transitDays: 3,
        metadata: {
          guaranteedDelivery: true,
          pickupDate: new Date().toISOString(),
        },
      },
      {
        carrier: CarrierType.UPS,
        service: 'UPS 2nd Day Air',
        serviceLevel: ServiceLevel.TWO_DAY,
        totalCharge: 28.75,
        currency: 'USD',
        transitDays: 2,
        metadata: {
          guaranteedDelivery: true,
          pickupDate: new Date().toISOString(),
        },
      },
      {
        carrier: CarrierType.UPS,
        service: 'UPS Next Day Air Saver',
        serviceLevel: ServiceLevel.NEXT_DAY,
        totalCharge: 45.20,
        currency: 'USD',
        transitDays: 1,
        metadata: {
          guaranteedDelivery: true,
          pickupDate: new Date().toISOString(),
          deliveryTime: 'End of Day',
        },
      },
      {
        carrier: CarrierType.UPS,
        service: 'UPS Next Day Air',
        serviceLevel: ServiceLevel.NEXT_DAY_AM,
        totalCharge: 62.50,
        currency: 'USD',
        transitDays: 1,
        metadata: {
          guaranteedDelivery: true,
          pickupDate: new Date().toISOString(),
          deliveryTime: '10:30 AM',
        },
      },
    ],
  };
}

/**
 * Generate mock rates for multi-carrier shopping
 */
export function generateMockMultiCarrierRates() {
  return {
    [CarrierType.UPS]: {
      success: true,
      data: generateMockRates(),
    },
  };
}

/**
 * Get demo mode status message
 */
export function getDemoModeMessage(): string {
  return 'Running in DEMO MODE - using mock data. Configure UPS_CLIENT_ID and UPS_CLIENT_SECRET in .env to use real API.';
}
