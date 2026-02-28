/**
 * Unit tests for AuthManager
 * Tests OAuth 2.0 token lifecycle management
 */

import { AuthManager } from '../auth-manager';
import axios from 'axios';
import {
  AuthenticationError,
  TimeoutError,
  NetworkError,
  MalformedResponseError,
} from '@/lib/errors/carrier-errors';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('AuthManager', () => {
  let authManager: AuthManager;
  const mockConfig = {
    oauthUrl: 'https://test.ups.com/oauth/token',
    clientId: 'test_client_id',
    clientSecret: 'test_client_secret',
    timeout: 5000,
    tokenRefreshBuffer: 300000, // 5 minutes
  };

  beforeEach(() => {
    authManager = new AuthManager(mockConfig, 'UPS');
    jest.clearAllMocks();
  });

  describe('Token Acquisition', () => {
    it('should successfully acquire a new token', async () => {
      const mockResponse = {
        data: {
          access_token: 'test_access_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const token = await authManager.getAccessToken();

      expect(token).toBe('test_access_token');
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        mockConfig.oauthUrl,
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: expect.stringContaining('Basic'),
          }),
        })
      );
    });

    it('should reuse valid cached token', async () => {
      const mockResponse = {
        data: {
          access_token: 'test_access_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // First call - should fetch token
      const token1 = await authManager.getAccessToken();

      // Second call - should reuse cached token
      const token2 = await authManager.getAccessToken();

      expect(token1).toBe(token2);
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
    });

    it('should refresh expired token', async () => {
      const mockResponse1 = {
        data: {
          access_token: 'token1',
          token_type: 'Bearer',
          expires_in: -1, // Already expired
        },
      };

      const mockResponse2 = {
        data: {
          access_token: 'token2',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post
        .mockResolvedValueOnce(mockResponse1)
        .mockResolvedValueOnce(mockResponse2);

      // First call
      await authManager.getAccessToken();

      // Second call - token expired, should fetch new one
      const token2 = await authManager.getAccessToken();

      expect(token2).toBe('token2');
      expect(mockedAxios.post).toHaveBeenCalledTimes(2);
    });

    it('should handle concurrent token requests', async () => {
      const mockResponse = {
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // Make multiple concurrent requests
      const [token1, token2, token3] = await Promise.all([
        authManager.getAccessToken(),
        authManager.getAccessToken(),
        authManager.getAccessToken(),
      ]);

      expect(token1).toBe(token2);
      expect(token2).toBe(token3);
      // Should only make one API call despite concurrent requests
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should throw AuthenticationError on 401', async () => {
      const error = {
        response: {
          status: 401,
          data: {
            error_description: 'Invalid credentials',
          },
        },
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(authManager.getAccessToken()).rejects.toThrow(
        AuthenticationError
      );
    });

    it('should throw TimeoutError on request timeout', async () => {
      const error = {
        code: 'ECONNABORTED',
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(authManager.getAccessToken()).rejects.toThrow(
        TimeoutError
      );
    });

    it('should throw NetworkError on network failure', async () => {
      const error = {
        request: {},
        isAxiosError: true,
      };

      mockedAxios.isAxiosError.mockReturnValue(true);
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(authManager.getAccessToken()).rejects.toThrow(
        NetworkError
      );
    });

    it('should throw MalformedResponseError on invalid response', async () => {
      const mockResponse = {
        data: {
          // Missing access_token
          token_type: 'Bearer',
        },
      };

      mockedAxios.isAxiosError.mockReturnValue(false);
      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await expect(authManager.getAccessToken()).rejects.toThrow(
        MalformedResponseError
      );
    });
  });

  describe('Token Management', () => {
    it('should clear cached token', async () => {
      const mockResponse = {
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      // Get token
      await authManager.getAccessToken();
      expect(mockedAxios.post).toHaveBeenCalledTimes(1);

      // Clear token
      authManager.clearToken();

      // Get token again - should fetch new one
      await authManager.getAccessToken();
      expect(mockedAxios.post).toHaveBeenCalledTimes(2);
    });

    it('should return token info', async () => {
      const mockResponse = {
        data: {
          access_token: 'test_token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // Before acquiring token
      let info = authManager.getTokenInfo();
      expect(info).toEqual({ hasToken: false, isValid: false });

      // After acquiring token
      await authManager.getAccessToken();
      info = authManager.getTokenInfo();
      expect(info).toMatchObject({
        hasToken: true,
        isValid: true,
      });
      expect(info?.expiresAt).toBeInstanceOf(Date);
    });
  });
});
