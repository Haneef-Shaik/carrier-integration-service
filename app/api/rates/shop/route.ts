/**
 * API Route: POST /api/rates/shop
 * Get shipping rates from all supported carriers for comparison
 */

import { NextRequest, NextResponse } from 'next/server';
import { CarrierService } from '@/lib/services/carrier-service';
import { CarrierError } from '@/lib/errors/carrier-errors';
import { DEMO_MODE_ENABLED, generateMockMultiCarrierRates, getDemoModeMessage } from '@/lib/demo/mock-data';

const carrierService = new CarrierService();

export async function POST(request: NextRequest) {
  try {
    const rateRequest = await request.json();

    // Check if demo mode is enabled
    if (DEMO_MODE_ENABLED) {
      console.log('🎭 DEMO MODE: Returning mock multi-carrier rate data');
      const mockResults = generateMockMultiCarrierRates();

      return NextResponse.json(
        {
          ...mockResults,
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

    // Get rates from all carriers
    const results = await carrierService.getRatesFromAllCarriers(rateRequest);

    // Format response with success/error status for each carrier
    const formattedResults: Record<string, any> = {};

    for (const [carrier, result] of Object.entries(results)) {
      if (result instanceof Error) {
        formattedResults[carrier] = {
          success: false,
          error: {
            code: result instanceof CarrierError ? result.code : 'UNKNOWN_ERROR',
            message: result.message,
          },
        };
      } else {
        formattedResults[carrier] = {
          success: true,
          data: result,
        };
      }
    }

    return NextResponse.json(formattedResults, { status: 200 });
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

  console.error('Unexpected error in /api/rates/shop:', error);
  return NextResponse.json(
    {
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
    { status: 500 }
  );
}
