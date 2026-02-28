/**
 * API Route: GET /api/health
 * Health check endpoint for all carriers
 */

import { NextResponse } from 'next/server';
import { CarrierService } from '@/lib/services/carrier-service';
import { DEMO_MODE_ENABLED, getDemoModeMessage } from '@/lib/demo/mock-data';

const carrierService = new CarrierService();

export async function GET() {
  try {
    // In demo mode, always return healthy
    if (DEMO_MODE_ENABLED) {
      return NextResponse.json(
        {
          status: 'healthy',
          mode: 'demo',
          message: getDemoModeMessage(),
          carriers: {
            UPS: true,
          },
          timestamp: new Date().toISOString(),
        },
        {
          status: 200,
          headers: {
            'X-Demo-Mode': 'true',
          },
        }
      );
    }

    const healthStatus = await carrierService.healthCheck();
    const allHealthy = Object.values(healthStatus).every((status) => status);

    return NextResponse.json(
      {
        status: allHealthy ? 'healthy' : 'degraded',
        carriers: healthStatus,
        timestamp: new Date().toISOString(),
      },
      { status: allHealthy ? 200 : 503 }
    );
  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
