# Cybership Carrier Integration Service

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![Tests](https://img.shields.io/badge/tests-48%20passing-success)](.)
[![Demo Mode](https://img.shields.io/badge/demo-available-orange)](.)

A production-ready, extensible shipping carrier integration service built with **Next.js 15, TypeScript, and modern best practices**. This service wraps the UPS Rating API to fetch real-time shipping rates and is architected to easily support additional carriers (FedEx, USPS, DHL) and operations (label generation, tracking, address validation).

**✨ No UPS credentials required to try it!** The service includes a built-in **Demo Mode** with realistic mock data.

## ⚡ Quick Start (30 Seconds)

```bash
git clone <your-repo-url>
cd carrier-integration-service
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) - That's it! The app runs in **Demo Mode** by default.

## 📋 Table of Contents

- [Quick Start](#-quick-start-30-seconds)
- [Overview](#-overview)
- [Architecture](#%EF%B8%8F-architecture--design-decisions)
- [Getting Started](#-getting-started)
- [Testing](#-testing-strategy)
- [API Endpoints](#-api-endpoints)
- [Demo Mode](#-demo-mode)
- [Testing OAuth](#-testing-oauth-connection)
- [Configuration](#-configuration)
- [Frontend UI](#-frontend-ui)
- [Key Features](#-key-features)

## 🎯 Overview

This project implements a full-stack Next.js application with:
- **Backend API Routes**: RESTful endpoints for rate shopping and carrier integration
- **Frontend UI**: Modern, responsive interface with labeled form fields and real-time feedback
- **Demo Mode**: Built-in mock data for testing without UPS credentials
- **OAuth 2.0 Authentication**: Full token lifecycle management with connection testing
- **Extensible Architecture**: Clean separation of concerns with pluggable carrier providers
- **Comprehensive Testing**: Unit and integration tests with >70% coverage
- **Type Safety**: Strong TypeScript types throughout the entire stack

## 🏗️ Architecture & Design Decisions

### Core Principles

1. **Clean Separation of Concerns**
   - Domain models are completely separate from external API shapes
   - Callers interact only with normalized internal types
   - External carrier APIs are abstracted behind a common interface

2. **Extensibility First**
   - Abstract `ICarrier` interface defines the contract for all carriers
   - Factory pattern for carrier instantiation
   - Adding a new carrier requires zero changes to existing code

3. **Transparent Authentication**
   - `AuthManager` handles OAuth 2.0 client-credentials flow
   - Automatic token caching and refresh
   - Token lifecycle completely abstracted from callers

4. **Robust Error Handling**
   - Custom error classes for different failure modes
   - Structured, actionable error responses
   - No swallowed exceptions

5. **Runtime Validation**
   - Zod schemas for all domain models
   - Input validation before any external API calls
   - Type-safe and runtime-safe

### Project Structure

```
carrier-integration-service/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── rates/               # Rate shopping endpoints
│   │   │   ├── route.ts         # POST /api/rates
│   │   │   └── shop/
│   │   │       └── route.ts     # POST /api/rates/shop
│   │   ├── health/
│   │   │   └── route.ts         # GET /api/health
│   │   └── test-connection/
│   │       └── route.ts         # POST /api/test-connection
│   ├── components/
│   │   └── NetworkBackground.tsx # Animated background
│   ├── layout.tsx               # Root layout
│   ├── page.tsx                 # Main UI with labeled forms
│   └── globals.css              # Global styles
├── lib/                          # Core business logic
│   ├── auth/                    # Authentication management
│   │   ├── auth-manager.ts      # OAuth 2.0 token lifecycle
│   │   └── __tests__/
│   ├── carriers/                # Carrier integrations
│   │   ├── carrier-interface.ts # Abstract carrier interface
│   │   ├── carrier-factory.ts   # Factory pattern
│   │   └── ups/                 # UPS implementation
│   │       ├── ups-provider.ts  # UPS carrier provider
│   │       ├── mapper.ts        # Request/response mapping
│   │       ├── types.ts         # UPS API types
│   │       └── __tests__/
│   ├── services/                # Service layer
│   │   ├── carrier-service.ts   # High-level orchestration
│   │   └── __tests__/
│   ├── demo/                    # Demo mode functionality
│   │   └── mock-data.ts         # Mock rate data generator
│   ├── types/                   # Domain models
│   │   └── domain.ts            # Core types
│   ├── validation/              # Runtime validation
│   │   └── schemas.ts           # Zod schemas
│   ├── errors/                  # Error handling
│   │   └── carrier-errors.ts    # Custom error classes
│   └── config/                  # Configuration
│       └── environment.ts       # Environment config
├── docs/                        # Documentation
│   ├── prd.md                  # Product requirements
│   └── assestemt_details.md    # Assessment details
├── .env.example                 # Environment template
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
├── jest.config.js               # Jest configuration
└── README.md                    # This file
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18.0.0 or higher
- **npm** or **yarn**

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd carrier-integration-service
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   **Note**: The service includes a **Demo Mode** that uses realistic mock data when UPS credentials are not configured. This allows you to test the UI and API without needing actual UPS developer credentials. The tests also use stubbed HTTP calls and don't require credentials.

4. **Run the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. **Test the Application**
   - The app starts in **Demo Mode** by default (no credentials needed)
   - Fill in the form and click "Get Rates" to see mock data
   - Use the "Test Connection" button to verify OAuth setup
   - Demo mode banner appears at the top when using mock data

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run test         # Run test suite
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
npm run lint         # Lint codebase
npm run type-check   # TypeScript type checking
```

## 🧪 Testing Strategy

Testing is a **critical requirement** for this service. Since live API calls are out of scope, the HTTP layer is stubbed using Jest mocks.

### Test Coverage

The test suite includes:

1. **Auth Manager Tests** ([lib/auth/__tests__/auth-manager.test.ts](lib/auth/__tests__/auth-manager.test.ts))
   - Token acquisition and caching
   - Token refresh on expiry
   - Concurrent request handling
   - Error scenarios (401, timeout, network failures)

2. **UPS Mapper Tests** ([lib/carriers/ups/__tests__/mapper.test.ts](lib/carriers/ups/__tests__/mapper.test.ts))
   - Domain model to UPS API transformation
   - UPS API to domain model transformation
   - Service level mapping
   - Multiple packages handling

3. **UPS Provider Integration Tests** ([lib/carriers/ups/__tests__/ups-provider.integration.test.ts](lib/carriers/ups/__tests__/ups-provider.integration.test.ts))
   - End-to-end request/response flow
   - Single and multiple rate responses
   - Token reuse across requests
   - Error handling (4xx, 5xx, rate limiting, malformed responses)

4. **Carrier Service Tests** ([lib/services/__tests__/carrier-service.test.ts](lib/services/__tests__/carrier-service.test.ts))
   - Input validation with Zod schemas
   - Service orchestration
   - Multi-carrier support

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode for development
npm run test:watch
```

## 📡 API Endpoints

### POST /api/rates

Get shipping rates from a specific carrier (default: UPS).

**Request Body:**
```json
{
  "origin": {
    "street1": "123 Main St",
    "city": "New York",
    "state": "NY",
    "postalCode": "10001",
    "country": "US"
  },
  "destination": {
    "street1": "456 Market St",
    "city": "San Francisco",
    "state": "CA",
    "postalCode": "94102",
    "country": "US"
  },
  "packages": [
    {
      "length": 12,
      "width": 8,
      "height": 6,
      "weight": 10,
      "dimensionUnit": "IN",
      "weightUnit": "LBS"
    }
  ],
  "serviceLevel": "GROUND"  // Optional
}
```

**Response (Live Mode):**
```json
{
  "rates": [
    {
      "carrier": "UPS",
      "service": "UPS Ground",
      "serviceLevel": "GROUND",
      "totalCharge": 25.50,
      "currency": "USD",
      "transitDays": 3,
      "metadata": {}
    }
  ]
}
```

**Response (Demo Mode):**
```json
{
  "rates": [
    {
      "carrier": "UPS",
      "service": "UPS Ground",
      "serviceLevel": "GROUND",
      "totalCharge": 12.45,
      "currency": "USD",
      "transitDays": 3,
      "metadata": { "guaranteedDelivery": false }
    },
    {
      "carrier": "UPS",
      "service": "UPS Next Day Air",
      "serviceLevel": "NEXT_DAY_AM",
      "totalCharge": 62.50,
      "currency": "USD",
      "transitDays": 1,
      "metadata": { "guaranteedDelivery": true, "deliveryTime": "10:30 AM" }
    }
  ],
  "_demo": true,
  "_message": "Running in DEMO MODE - using mock data..."
}
```

### POST /api/rates/shop

Get rates from all supported carriers for comparison.

**Request Body:** Same as `/api/rates`

**Response:**
```json
{
  "UPS": {
    "success": true,
    "data": {
      "rates": [...]
    }
  }
}
```

### GET /api/health

Health check endpoint for all carriers.

**Response (Live Mode):**
```json
{
  "status": "healthy",
  "carriers": {
    "UPS": true
  },
  "timestamp": "2026-02-28T12:00:00.000Z"
}
```

**Response (Demo Mode):**
```json
{
  "status": "healthy",
  "mode": "demo",
  "message": "Running in DEMO MODE - using mock data...",
  "carriers": {
    "UPS": true
  },
  "timestamp": "2026-02-28T12:00:00.000Z"
}
```

### POST /api/test-connection

Test OAuth 2.0 connection to UPS API without making a full rate request.

**Request:** No body required

**Response (Demo Mode):**
```json
{
  "success": true,
  "mode": "demo",
  "message": "Demo mode is active. No real API connection needed.",
  "credentials": "placeholder"
}
```

**Response (Live Mode - Success):**
```json
{
  "success": true,
  "mode": "live",
  "message": "Successfully authenticated with UPS API",
  "credentials": "valid",
  "hasToken": true,
  "tokenValid": true,
  "expiresAt": "2026-02-28T13:00:00.000Z"
}
```

**Response (Live Mode - Failed):**
```json
{
  "success": false,
  "mode": "live",
  "error": "INVALID_CREDENTIALS",
  "message": "OAuth authentication failed with status 401",
  "details": "AUTH_ERROR"
}
```

## 🎨 Frontend UI

The application includes a modern, responsive UI built with:
- **React 19** with Next.js 15 App Router
- **Tailwind CSS** for styling
- **TypeScript** for type safety

### Features

- **Labeled Form Fields**: Clear labels for all address inputs (Street Address, City, State, ZIP Code, Country Code)
- **Demo Mode Banner**: Visual indicator when running in demo mode with mock data
- **Connection Test Tool**: Built-in OAuth connection tester in the sidebar
- **Real-time Rate Fetching**: Instant rate quotes with loading states
- **Beautiful Rate Display**: Sorted rates with best rate highlighting
- **Package Input**: Dimensions and weight with unit selection
- **Service Level Selection**: Filter by shipping speed (Ground, 2-Day, Next Day, etc.)
- **Error Handling**: Detailed error messages with visual feedback
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Dark Mode**: Modern dark theme with animated background

## 🔧 Configuration

All configuration is managed through environment variables. See [.env.example](.env.example) for available options:

```env
# UPS API Configuration
UPS_CLIENT_ID=your_ups_client_id_here
UPS_CLIENT_SECRET=your_ups_client_secret_here
UPS_API_BASE_URL=https://wwwcie.ups.com/api
UPS_OAUTH_URL=https://wwwcie.ups.com/security/v1/oauth/token

# API Configuration
API_TIMEOUT_MS=30000
TOKEN_REFRESH_BUFFER_MS=300000

# Demo Mode (optional)
DEMO_MODE=false  # Set to 'true' to force demo mode
```

### 🎭 Demo Mode

The service automatically runs in **Demo Mode** when:
- `UPS_CLIENT_ID` is set to the placeholder value (`your_ups_client_id_here`)
- `UPS_CLIENT_ID` is not configured
- `DEMO_MODE=true` is explicitly set

In Demo Mode:
- API returns realistic mock rate data
- No actual API calls are made to UPS
- UI displays a banner indicating demo mode is active
- Perfect for testing and development without credentials

**Mock Rates Provided:**
| Service | Price | Transit Days | Delivery Time |
|---------|-------|--------------|---------------|
| UPS Ground | $12.45 | 3 days | - |
| UPS 3 Day Select | $18.90 | 3 days | Guaranteed |
| UPS 2nd Day Air | $28.75 | 2 days | Guaranteed |
| UPS Next Day Air Saver | $45.20 | 1 day | End of Day |
| UPS Next Day Air | $62.50 | 1 day | 10:30 AM |

To use **real UPS API**:
1. Sign up at [https://developer.ups.com/](https://developer.ups.com/)
2. Create an application and get your Client ID and Secret
3. Update `.env` with your real credentials
4. Restart the dev server
5. Use the **"Test Connection"** button in the UI to verify your credentials work

### 🔌 Testing OAuth Connection

The service includes a dedicated connection test tool to verify your UPS OAuth credentials:

**Via UI (Recommended):**
1. Open [http://localhost:3000](http://localhost:3000)
2. Look for the "Connection Test" panel in the right sidebar
3. Click "Test Connection" button
4. View the result:
   - ✅ **Success**: Green indicator showing credentials are valid
   - ❌ **Failed**: Red indicator with error details (401 = invalid credentials, 408 = timeout, 503 = network error)

**Via API:**
```bash
curl -X POST http://localhost:3000/api/test-connection
```

**Demo Mode Response:**
```json
{
  "success": true,
  "mode": "demo",
  "message": "Demo mode is active. No real API connection needed."
}
```

**Live Mode Success:**
```json
{
  "success": true,
  "mode": "live",
  "message": "Successfully authenticated with UPS API",
  "hasToken": true,
  "tokenValid": true
}
```

**Common Errors:**
- `INVALID_CREDENTIALS` (401): Check your Client ID and Secret
- `TIMEOUT` (408): Network or UPS API is slow
- `NETWORK_ERROR` (503): Cannot reach UPS servers

## 🔌 Extensibility: Adding New Carriers

The architecture makes it trivial to add new carriers:

1. **Create a new provider** (e.g., `lib/carriers/fedex/fedex-provider.ts`)
   ```typescript
   export class FedExProvider extends AuthenticatedCarrier {
     getType(): CarrierType {
       return CarrierType.FEDEX;
     }

     async getRates(request: RateRequest): Promise<RateResponse> {
       // Implement FedEx API integration
     }
   }
   ```

2. **Update the factory** ([lib/carriers/carrier-factory.ts](lib/carriers/carrier-factory.ts))
   ```typescript
   case CarrierType.FEDEX:
     return new FedExProvider(this.getFedExConfig());
   ```

3. **Add configuration**
   - Update environment variables
   - Add config method to factory

That's it! No changes to existing UPS code, service layer, or API routes required.

## 🎯 Key Features

### ✅ Requirements Met

- [x] **Rate Shopping**: Normalized rate requests/responses
- [x] **OAuth 2.0 Authentication**: Full token lifecycle management
- [x] **Extensible Architecture**: Clean carrier abstraction
- [x] **Configuration Management**: Environment-based config
- [x] **Strong Types**: TypeScript throughout
- [x] **Runtime Validation**: Zod schemas
- [x] **Error Handling**: Structured error responses
- [x] **Integration Tests**: Stubbed HTTP with realistic payloads
- [x] **UI**: Simple frontend for testing (bonus)
- [x] **Documentation**: Comprehensive README

### 🎁 Bonus Features

- **Demo Mode**: Built-in mock data for testing without real UPS credentials
- **Connection Testing**: Dedicated endpoint to test OAuth credentials independently
- **Modern Next.js 15** with App Router and React 19
- **Enhanced UI/UX**:
  - Labeled form fields for better usability
  - Demo mode banner with clear messaging
  - Connection test tool in sidebar
  - Animated network background
  - Responsive design with dark theme
- **Health Check Endpoint**: Monitor carrier availability
- **Multi-Carrier Rate Shopping**: Compare rates across carriers
- **Best Rate Finder**: Automatic highlighting of cheapest option
- **Comprehensive Error Handling**: User-friendly error messages throughout
- **TypeScript Throughout**: Full type safety from frontend to backend

## 🚀 Future Improvements

Given more time beyond the 2-4 hour scope, I would enhance:

1. **Distributed Caching**
   - Redis for shared OAuth tokens across instances
   - Improved horizontal scalability

2. **Resiliency Patterns**
   - Exponential backoff for transient failures
   - Circuit breaker pattern
   - Request retry logic with jitter

3. **Additional Operations**
   - Label purchase API
   - Shipment tracking
   - Address validation
   - Pickup scheduling

4. **Monitoring & Observability**
   - Structured logging (Winston/Pino)
   - Metrics collection (Prometheus)
   - Distributed tracing (OpenTelemetry)
   - Error tracking (Sentry)

5. **API Enhancements**
   - Rate limiting
   - Request caching
   - Webhook support for tracking updates
   - Batch operations

6. **Security**
   - API key authentication
   - Rate limiting per client
   - Request signing
   - IP whitelisting

7. **Additional Carriers**
   - FedEx integration
   - USPS integration
   - DHL integration
   - Regional carriers

## 📝 Design Trade-offs

1. **In-Memory Token Caching**
   - **Pro**: Simple, no external dependencies
   - **Con**: Doesn't work across multiple instances
   - **Solution**: Would use Redis in production

2. **Next.js for Backend**
   - **Pro**: Full-stack in one framework, great DX
   - **Con**: Slightly heavier than Express/Fastify
   - **Rationale**: Provides both API and UI, perfect for demo

3. **No Database**
   - **Pro**: Stateless, easier to scale
   - **Con**: Can't persist rate quotes for analytics
   - **Rationale**: Not required for MVP, can add later

## 🤝 Contributing

This is a take-home assessment project. For production use, please:
1. Add actual UPS API credentials
2. Implement additional carriers
3. Add comprehensive logging
4. Set up CI/CD pipeline
5. Add API documentation (Swagger/OpenAPI)

## 📄 License

This project is for assessment purposes.

## 👤 Author

**Haneef**

---

**Built with ❤️ using Next.js, TypeScript, and modern web technologies**
