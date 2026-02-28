/**
 * API Route: POST /api/test-connection
 * Test UPS OAuth connection without making a full rate request
 */

import { NextResponse } from 'next/server';
import { AuthManager } from '@/lib/auth/auth-manager';
import { loadEnvironmentConfig } from '@/lib/config/environment';
import { DEMO_MODE_ENABLED } from '@/lib/demo/mock-data';

export async function POST() {
  try {
    // Check if in demo mode
    if (DEMO_MODE_ENABLED) {
      return NextResponse.json({
        success: true,
        mode: 'demo',
        message: 'Demo mode is active. No real API connection needed.',
        credentials: 'placeholder',
      });
    }

    // Get UPS config
    const config = loadEnvironmentConfig();
    const upsConfig = {
      clientId: config.ups.clientId,
      clientSecret: config.ups.clientSecret,
      oauthUrl: config.ups.oauthUrl,
      timeout: config.api.timeout,
    };

    // Create auth manager
    const authManager = new AuthManager(upsConfig, 'UPS');

    // Try to get a token
    const accessToken = await authManager.getAccessToken();
    const tokenInfo = authManager.getTokenInfo();

    return NextResponse.json({
      success: true,
      mode: 'live',
      message: 'Successfully authenticated with UPS API',
      credentials: 'valid',
      hasToken: !!accessToken,
      tokenValid: tokenInfo?.isValid,
      expiresAt: tokenInfo?.expiresAt?.toISOString(),
    });
  } catch (error: any) {
    console.error('Connection test failed:', error);

    // Determine error type
    let errorType = 'UNKNOWN_ERROR';
    let statusCode = 500;

    if (error.code === 'AUTH_ERROR' || error.message?.includes('401')) {
      errorType = 'INVALID_CREDENTIALS';
      statusCode = 401;
    } else if (error.code === 'TIMEOUT_ERROR' || error.message?.includes('timeout')) {
      errorType = 'TIMEOUT';
      statusCode = 408;
    } else if (error.message?.includes('ENOTFOUND') || error.message?.includes('network')) {
      errorType = 'NETWORK_ERROR';
      statusCode = 503;
    }

    return NextResponse.json(
      {
        success: false,
        mode: 'live',
        error: errorType,
        message: error.message || 'Failed to connect to UPS API',
        details: error.code || error.name,
      },
      { status: statusCode }
    );
  }
}
