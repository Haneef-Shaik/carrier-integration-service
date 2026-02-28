'use client';

import { useState } from 'react';
import { RateRequest, ServiceLevel } from '@/lib/types/domain';
import NetworkBackground from './components/NetworkBackground';

interface RateResult {
  carrier: string;
  service: string;
  totalCharge: number;
  currency: string;
  transitDays?: number;
  deliveryDate?: string;
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [rates, setRates] = useState<RateResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoMessage, setDemoMessage] = useState<string>('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    tested: boolean;
    success: boolean;
    mode?: string;
    message?: string;
  }>({ tested: false, success: false });

  const [formData, setFormData] = useState({
    originStreet1: '123 Main St',
    originCity: 'New York',
    originState: 'NY',
    originPostalCode: '10001',
    originCountry: 'US',
    destStreet1: '456 Market St',
    destCity: 'San Francisco',
    destState: 'CA',
    destPostalCode: '94102',
    destCountry: 'US',
    weight: '10',
    length: '12',
    width: '8',
    height: '6',
    dimensionUnit: 'IN',
    weightUnit: 'LBS',
    serviceLevel: '',
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setConnectionStatus({ tested: false, success: false });

    try {
      const response = await fetch('/api/test-connection', {
        method: 'POST',
      });

      const data = await response.json();

      setConnectionStatus({
        tested: true,
        success: data.success,
        mode: data.mode,
        message: data.message,
      });
    } catch (err: any) {
      setConnectionStatus({
        tested: true,
        success: false,
        message: err.message || 'Failed to test connection',
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRates([]);

    const rateRequest: RateRequest = {
      origin: {
        street1: formData.originStreet1,
        city: formData.originCity,
        state: formData.originState,
        postalCode: formData.originPostalCode,
        country: formData.originCountry,
      },
      destination: {
        street1: formData.destStreet1,
        city: formData.destCity,
        state: formData.destState,
        postalCode: formData.destPostalCode,
        country: formData.destCountry,
      },
      packages: [
        {
          weight: parseFloat(formData.weight),
          length: parseFloat(formData.length),
          width: parseFloat(formData.width),
          height: parseFloat(formData.height),
          dimensionUnit: formData.dimensionUnit as 'IN' | 'CM',
          weightUnit: formData.weightUnit as 'LBS' | 'KG',
        },
      ],
      serviceLevel: formData.serviceLevel
        ? (formData.serviceLevel as ServiceLevel)
        : undefined,
    };

    try {
      const response = await fetch('/api/rates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(rateRequest),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch rates');
      }

      // Check if demo mode
      if (data._demo) {
        setIsDemoMode(true);
        setDemoMessage(data._message || 'Running in demo mode');
      } else {
        setIsDemoMode(false);
        setDemoMessage('');
      }

      setRates(data.rates);
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching rates');
    } finally {
      setLoading(false);
    }
  };

  const inputClasses =
    'w-full px-4 py-2.5 bg-gray-900/50 border border-gray-800 rounded-lg focus:ring-1 focus:ring-slate-500 focus:border-slate-500 transition-all text-gray-100 placeholder-gray-500 backdrop-blur-sm';

  return (
    <div className="min-h-screen bg-gray-950 relative">
      <NetworkBackground />

      {/* Content Layer */}
      <div className="relative z-10">
        {/* Minimalist Header */}
        <header className="border-b border-gray-800/50 backdrop-blur-md bg-gray-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 bg-slate-700 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-5 h-5 text-slate-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-white">
                    Cybership
                  </h1>
                  <p className="text-xs text-gray-500">
                    Carrier Integration
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="px-3 py-1 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-md flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                  <span>Connected</span>
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Demo Mode Banner */}
          {isDemoMode && (
            <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 backdrop-blur-md">
              <div className="flex items-start space-x-3">
                <svg
                  className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-amber-300 mb-1">
                    🎭 Demo Mode Active
                  </h4>
                  <p className="text-xs text-amber-200/80 leading-relaxed">
                    {demoMessage}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Page Title */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-white mb-1">
              Rate Shopping
            </h2>
            <p className="text-sm text-gray-400">
              Compare shipping rates in real-time
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form Section */}
            <div className="lg:col-span-2">
              <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/50 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-800/50">
                  <h3 className="text-sm font-medium text-gray-300">
                    Shipment Details
                  </h3>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                  {/* Origin & Destination */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Origin */}
                    <div className="space-y-3">
                      <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        Origin
                      </label>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1.5">
                          Street Address
                        </label>
                        <input
                          type="text"
                          name="originStreet1"
                          placeholder="123 Main St"
                          value={formData.originStreet1}
                          onChange={handleInputChange}
                          required
                          className={inputClasses}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            City
                          </label>
                          <input
                            type="text"
                            name="originCity"
                            placeholder="New York"
                            value={formData.originCity}
                            onChange={handleInputChange}
                            required
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            State
                          </label>
                          <input
                            type="text"
                            name="originState"
                            placeholder="NY"
                            value={formData.originState}
                            onChange={handleInputChange}
                            required
                            maxLength={2}
                            className={inputClasses}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            ZIP Code
                          </label>
                          <input
                            type="text"
                            name="originPostalCode"
                            placeholder="10001"
                            value={formData.originPostalCode}
                            onChange={handleInputChange}
                            required
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            Country Code
                          </label>
                          <input
                            type="text"
                            name="originCountry"
                            placeholder="US"
                            value={formData.originCountry}
                            onChange={handleInputChange}
                            required
                            maxLength={2}
                            className={inputClasses}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Destination */}
                    <div className="space-y-3">
                      <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
                        Destination
                      </label>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1.5">
                          Street Address
                        </label>
                        <input
                          type="text"
                          name="destStreet1"
                          placeholder="456 Market St"
                          value={formData.destStreet1}
                          onChange={handleInputChange}
                          required
                          className={inputClasses}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            City
                          </label>
                          <input
                            type="text"
                            name="destCity"
                            placeholder="San Francisco"
                            value={formData.destCity}
                            onChange={handleInputChange}
                            required
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            State
                          </label>
                          <input
                            type="text"
                            name="destState"
                            placeholder="CA"
                            value={formData.destState}
                            onChange={handleInputChange}
                            required
                            maxLength={2}
                            className={inputClasses}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            ZIP Code
                          </label>
                          <input
                            type="text"
                            name="destPostalCode"
                            placeholder="94102"
                            value={formData.destPostalCode}
                            onChange={handleInputChange}
                            required
                            className={inputClasses}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1.5">
                            Country Code
                          </label>
                          <input
                            type="text"
                            name="destCountry"
                            placeholder="US"
                            value={formData.destCountry}
                            onChange={handleInputChange}
                            required
                            maxLength={2}
                            className={inputClasses}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Package Details */}
                  <div className="space-y-4 pt-2">
                    <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Package Details
                    </label>

                    {/* Weight */}
                    <div>
                      <label className="block text-xs text-gray-500 mb-2">
                        Weight
                      </label>
                      <div className="flex space-x-2">
                        <input
                          type="number"
                          name="weight"
                          placeholder="10"
                          value={formData.weight}
                          onChange={handleInputChange}
                          required
                          step="0.1"
                          min="0.1"
                          className={`${inputClasses} flex-1`}
                        />
                        <select
                          name="weightUnit"
                          value={formData.weightUnit}
                          onChange={handleInputChange}
                          className={`${inputClasses} w-24`}
                        >
                          <option value="LBS">LBS</option>
                          <option value="KG">KG</option>
                        </select>
                      </div>
                    </div>

                    {/* Dimensions */}
                    <div>
                      <label className="block text-xs text-gray-500 mb-2">
                        Dimensions (L × W × H)
                      </label>
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <input
                          type="number"
                          name="length"
                          placeholder="Length"
                          value={formData.length}
                          onChange={handleInputChange}
                          required
                          step="0.1"
                          min="0.1"
                          className={inputClasses}
                        />
                        <input
                          type="number"
                          name="width"
                          placeholder="Width"
                          value={formData.width}
                          onChange={handleInputChange}
                          required
                          step="0.1"
                          min="0.1"
                          className={inputClasses}
                        />
                        <input
                          type="number"
                          name="height"
                          placeholder="Height"
                          value={formData.height}
                          onChange={handleInputChange}
                          required
                          step="0.1"
                          min="0.1"
                          className={inputClasses}
                        />
                      </div>
                      <select
                        name="dimensionUnit"
                        value={formData.dimensionUnit}
                        onChange={handleInputChange}
                        className={inputClasses}
                      >
                        <option value="IN">Inches</option>
                        <option value="CM">Centimeters</option>
                      </select>
                    </div>

                    {/* Service Level */}
                    <div>
                      <label className="block text-xs text-gray-500 mb-2">
                        Service Level (Optional)
                      </label>
                      <select
                        name="serviceLevel"
                        value={formData.serviceLevel}
                        onChange={handleInputChange}
                        className={inputClasses}
                      >
                        <option value="">All Services</option>
                        <option value="GROUND">Ground</option>
                        <option value="TWO_DAY">2-Day</option>
                        <option value="NEXT_DAY">Next Day</option>
                        <option value="NEXT_DAY_AM">Next Day AM</option>
                        <option value="THREE_DAY">3-Day</option>
                      </select>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-slate-700 hover:bg-slate-600 disabled:bg-gray-800 text-white font-medium py-3 px-6 rounded-lg transition-all duration-200 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <svg
                          className="animate-spin h-4 w-4 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        <span className="text-sm">Fetching...</span>
                      </>
                    ) : (
                      <span className="text-sm">Get Rates</span>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Results Section */}
            <div className="lg:col-span-1 space-y-4">
              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 backdrop-blur-md">
                  <div className="flex items-start space-x-2">
                    <svg
                      className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <div className="flex-1">
                      <p className="text-xs text-red-300">{error}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Results */}
              {rates.length > 0 ? (
                <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/50 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-800/50">
                    <h3 className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Results ({rates.length})
                    </h3>
                  </div>

                  <div className="divide-y divide-gray-800/50">
                    {rates.map((rate, index) => (
                      <div
                        key={index}
                        className="p-4 hover:bg-gray-800/30 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="text-sm font-medium text-white">
                              {rate.carrier}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              {rate.service}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-semibold text-white">
                              ${rate.totalCharge.toFixed(2)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {rate.currency}
                            </div>
                          </div>
                        </div>
                        {rate.transitDays && (
                          <div className="text-xs text-gray-500">
                            {rate.transitDays} business day
                            {rate.transitDays !== 1 ? 's' : ''}
                          </div>
                        )}
                        {index === 0 && rates.length > 1 && (
                          <div className="mt-2">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Best Rate
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                !loading &&
                !error && (
                  <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/50 rounded-lg p-8 text-center">
                    <div className="w-12 h-12 bg-gray-800/50 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <svg
                        className="w-6 h-6 text-gray-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <p className="text-xs text-gray-500">
                      Enter details to get rates
                    </p>
                  </div>
                )
              )}

              {/* Connection Test */}
              <div className="bg-gray-900/40 backdrop-blur-md border border-gray-800/50 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-800/50">
                  <h3 className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Connection Test
                  </h3>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Test your UPS OAuth credentials to verify they work before making rate requests.
                  </p>

                  <button
                    onClick={handleTestConnection}
                    disabled={testingConnection}
                    className="w-full bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800/50 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 disabled:cursor-not-allowed flex items-center justify-center space-x-2 text-sm"
                  >
                    {testingConnection ? (
                      <>
                        <svg
                          className="animate-spin h-4 w-4 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        <span>Testing...</span>
                      </>
                    ) : (
                      <>
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"
                          />
                        </svg>
                        <span>Test Connection</span>
                      </>
                    )}
                  </button>

                  {/* Connection Status */}
                  {connectionStatus.tested && (
                    <div
                      className={`p-3 rounded-lg border ${
                        connectionStatus.success
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-red-500/10 border-red-500/30'
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        {connectionStatus.success ? (
                          <svg
                            className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        )}
                        <div className="flex-1">
                          <p
                            className={`text-xs font-medium mb-0.5 ${
                              connectionStatus.success
                                ? 'text-emerald-300'
                                : 'text-red-300'
                            }`}
                          >
                            {connectionStatus.success ? 'Connected' : 'Failed'}
                            {connectionStatus.mode && ` (${connectionStatus.mode})`}
                          </p>
                          <p
                            className={`text-xs ${
                              connectionStatus.success
                                ? 'text-emerald-200/80'
                                : 'text-red-200/80'
                            }`}
                          >
                            {connectionStatus.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Info */}
              <div className="bg-slate-700/20 backdrop-blur-md border border-slate-700/30 rounded-lg p-4">
                <p className="text-xs text-gray-400 leading-relaxed">
                  Real-time rates from UPS. Easily extensible to support
                  FedEx, USPS, DHL, and more carriers.
                </p>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-16 border-t border-gray-800/50 backdrop-blur-md bg-gray-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0 text-xs">
              <div className="text-gray-500">
                Trusted by 3PLs and brands
              </div>
              <div className="flex items-center space-x-4">
                <a
                  href="/api/health"
                  className="text-gray-500 hover:text-gray-300 transition-colors"
                >
                  API Status
                </a>
                <span className="text-gray-700">·</span>
                <span className="text-gray-600">© 2026 Cybership</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
