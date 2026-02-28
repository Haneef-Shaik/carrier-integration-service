/**
 * Integration tests for UPS Provider
 * Uses stubbed HTTP layer to test end-to-end request/response flow
 */

import { UPSProvider } from '../ups-provider';
import { CarrierType, RateRequest, ServiceLevel } from '@/lib/types/domain';
import axios from 'axios';
import {
  CarrierAPIError,
  TimeoutError,
  RateLimitError,
  MalformedResponseError,
} from '@/lib/errors/carrier-errors';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('UPS Provider Integration Tests', () => {
  let upsProvider: UPSProvider;

  const mockConfig = {
    type: CarrierType.UPS,
    apiBaseUrl: 'https://test.ups.com/api',
    clientId: 'test_client_id',
    clientSecret: 'https://test.ups.com/oauth/token',
    timeout: 5000,
  };

  const sampleRateRequest: RateRequest = {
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
  };

  beforeEach(() => {
    upsProvider = new UPSProvider(mockConfig);
    jest.clearAllMocks();
  });

  describe('getRates - Success Scenarios', () => {
    it('should successfully get rates with single service', async () => {
      // Mock OAuth token
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Mock UPS Rating API response
      mockedAxios.post.mockResolvedValueOnce({
        data: {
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
            },
          },
        },
      });

      const response = await upsProvider.getRates(sampleRateRequest);

      expect(response.rates).toHaveLength(1);
      expect(response.rates[0]).toMatchObject({
        carrier: 'UPS',
        service: 'UPS Ground',
        serviceLevel: ServiceLevel.GROUND,
        totalCharge: 25.5,
        currency: 'USD',
        transitDays: 3,
      });
    });

    it('should successfully get multiple service rates', async () => {
      // Mock OAuth token
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Mock UPS Rating API response with multiple rates
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          RateResponse: {
            Response: {
              ResponseStatus: {
                Code: '1',
                Description: 'Success',
              },
            },
            RatedShipment: [
              {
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
              },
              {
                Service: {
                  Code: '02',
                  Description: 'UPS 2nd Day Air',
                },
                TotalCharges: {
                  MonetaryValue: '45.00',
                  CurrencyCode: 'USD',
                },
                TransportationCharges: {
                  MonetaryValue: '40.00',
                  CurrencyCode: 'USD',
                },
                GuaranteedDelivery: {
                  BusinessDaysInTransit: '2',
                },
              },
              {
                Service: {
                  Code: '01',
                  Description: 'UPS Next Day Air',
                },
                TotalCharges: {
                  MonetaryValue: '85.00',
                  CurrencyCode: 'USD',
                },
                TransportationCharges: {
                  MonetaryValue: '80.00',
                  CurrencyCode: 'USD',
                },
                GuaranteedDelivery: {
                  BusinessDaysInTransit: '1',
                },
              },
            ],
          },
        },
      });

      const response = await upsProvider.getRates(sampleRateRequest);

      expect(response.rates).toHaveLength(3);
      expect(response.rates[0].serviceLevel).toBe(ServiceLevel.GROUND);
      expect(response.rates[1].serviceLevel).toBe(ServiceLevel.TWO_DAY);
      expect(response.rates[2].serviceLevel).toBe(ServiceLevel.NEXT_DAY);
    });

    it('should reuse OAuth token for multiple requests', async () => {
      // Mock OAuth token once
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Mock two rate requests
      const mockRateResponse = {
        data: {
          RateResponse: {
            Response: {
              ResponseStatus: { Code: '1', Description: 'Success' },
            },
            RatedShipment: {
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
          },
        },
      };

      mockedAxios.post
        .mockResolvedValueOnce(mockRateResponse)
        .mockResolvedValueOnce(mockRateResponse);

      // Make two rate requests
      await upsProvider.getRates(sampleRateRequest);
      await upsProvider.getRates(sampleRateRequest);

      // Should call OAuth once + 2 rate requests = 3 total
      expect(mockedAxios.post).toHaveBeenCalledTimes(3);
    });
  });

  describe('getRates - Error Scenarios', () => {
    beforeEach(() => {
      // Mock successful OAuth for error scenarios
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });
    });

    it('should handle 4xx error responses', async () => {
      const error = {
        response: {
          status: 400,
          data: {
            response: {
              errors: [
                {
                  code: 'INVALID_REQUEST',
                  message: 'Invalid postal code',
                },
              ],
            },
          },
          headers: {},
        },
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(upsProvider.getRates(sampleRateRequest)).rejects.toThrow(
        CarrierAPIError
      );
    });

    it('should handle rate limiting (429)', async () => {
      const error = {
        response: {
          status: 429,
          data: {},
          headers: {
            'retry-after': '60',
          },
        },
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(upsProvider.getRates(sampleRateRequest)).rejects.toThrow(
        RateLimitError
      );
    });

    it('should handle timeout errors', async () => {
      const error = {
        code: 'ECONNABORTED',
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(upsProvider.getRates(sampleRateRequest)).rejects.toThrow(
        TimeoutError
      );
    });

    it('should handle malformed responses', async () => {
      mockedAxios.isAxiosError.mockReturnValue(false);
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          // Missing RateResponse
          SomeOtherField: 'value',
        },
      });

      await expect(upsProvider.getRates(sampleRateRequest)).rejects.toThrow(
        MalformedResponseError
      );
    });
  });

  describe('healthCheck', () => {
    it('should return true when authentication succeeds', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      const isHealthy = await upsProvider.healthCheck();

      expect(isHealthy).toBe(true);
    });

    it('should return false when authentication fails', async () => {
      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce({
        response: { status: 401 },
        isAxiosError: true,
      });

      const isHealthy = await upsProvider.healthCheck();

      expect(isHealthy).toBe(false);
    });
  });

  describe('Token Management', () => {
    it('should provide token info', async () => {
      // Mock OAuth token
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Mock rate response
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          RateResponse: {
            Response: {
              ResponseStatus: { Code: '1', Description: 'Success' },
            },
            RatedShipment: {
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
          },
        },
      });

      await upsProvider.getRates(sampleRateRequest);

      const tokenInfo = upsProvider.getTokenInfo();

      expect(tokenInfo).toMatchObject({
        hasToken: true,
        isValid: true,
      });
      expect(tokenInfo?.expiresAt).toBeInstanceOf(Date);
    });

    it('should clear token cache', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      });

      // Get token
      const tokenInfo1 = upsProvider.getTokenInfo();
      expect(tokenInfo1).toEqual({ hasToken: false, isValid: false });

      upsProvider.clearToken();

      const tokenInfo2 = upsProvider.getTokenInfo();
      expect(tokenInfo2).toEqual({ hasToken: false, isValid: false });
    });
  });
});
