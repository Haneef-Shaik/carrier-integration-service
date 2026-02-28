/**
 * API Route: POST /api/rates
 * Get shipping rates from a specific carrier or default UPS
 */

import { NextRequest, NextResponse } from 'next/server';
import { CarrierService } from '@/lib/services/carrier-service';
import { CarrierType } from '@/lib/types/domain';
import { CarrierError } from '@/lib/errors/carrier-errors';
import { DEMO_MODE_ENABLED, generateMockRates, getDemoModeMessage } from '@/lib/demo/mock-data';

const carrierService = new CarrierService();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { carrier = CarrierType.UPS, ...rateRequest } = body;

    // Check if demo mode is enabled
    if (DEMO_MODE_ENABLED) {
      console.log('🎭 DEMO MODE: Returning mock rate data');
      const mockResponse = generateMockRates();

      return NextResponse.json(
        {
          ...mockResponse,
          _demo: true,
          _message: getDemoModeMessage(),
        },
        {
          status: 200,
          headers: {
            'X-Demo-Mode': 'true',
          },
        }
      );
    }

    // Validate carrier type
    const supportedCarriers = carrierService.getSupportedCarriers();
    if (carrier && !supportedCarriers.includes(carrier)) {
      return NextResponse.json(
        {
          error: 'INVALID_CARRIER',
          message: `Unsupported carrier: ${carrier}. Supported carriers: ${supportedCarriers.join(', ')}`,
        },
        { status: 400 }
      );
    }

    // Get rates
    const response = await carrierService.getRates(rateRequest, carrier);

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    return handleError(error);
  }
}

function handleError(error: any) {
  if (error instanceof CarrierError) {
    return NextResponse.json(
      error.toJSON(),
      { status: error.statusCode || 500 }
    );
  }

  console.error('Unexpected error in /api/rates:', error);
  return NextResponse.json(
    {
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
    { status: 500 }
  );
}
