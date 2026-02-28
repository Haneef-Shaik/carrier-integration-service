# Architecture Documentation

## System Architecture

This document provides a detailed overview of the Carrier Integration Service architecture.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                      │
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │ Rate Request │    │ Rate Display │    │  Connection  │       │
│  │  Form with   │    │  Component   │    │  Test Tool   │       │
│  │   Labels     │    │+ Demo Banner │    │              │       │
│  └──────┬───────┘    └──────▲───────┘    └──────┬───────┘       │
│         │                   │                     │             │
└─────────┼───────────────────┼─────────────────────┼─────────────┘
          │                   │                     │
          ▼                   │                     │
┌─────────────────────────────────────────────────────────────────┐
│                      API Routes (Next.js)                       │
│                                                                 │
│  ┌───────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐   │
│  │POST /api/ │  │POST /api/│  │GET /api/ │  │POST /api/test-│   │
│  │rates      │  │rates/shop│  │health    │  │connection     │   │
│  └─────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬───────┘   │
│        │             │              │                │          │
└────────┼─────────────┼──────────────┼────────────────┼──────────┘
         │             │              │                │
         ▼             ▼              ▼                │
┌────────────────────────────────────────────────────┐ │
│             Demo Mode Layer (Optional)             │ │
│  ┌───────────────────────────────────────────────┐ │ │
│  │  - Auto-detect placeholder credentials        │ │ │
│  │  - Generate realistic mock data               │ │ │
│  │  - Bypass real API calls                      │ │ │
│  └───────────────────────────────────────────────┘ │ │
└────────────────────────────────────────────────────┘ │
                                                       │
         ┌─────────────────────────────────────────────┘
         │             │              │
         ▼             ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       Service Layer                             │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Carrier Service                             │   │
│  │  - Input Validation (Zod)                                │   │
│  │  - Rate Shopping Orchestration                           │   │
│  │  - Multi-Carrier Coordination                            │   │
│  └────────────────────────┬─────────────────────────────────┘   │
│                           │                                     │
└───────────────────────────┼─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Carrier Factory                            │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Creates and manages carrier instances                   │   │
│  │  Implements Factory Pattern for extensibility            │   │
│  └────────────────────────┬─────────────────────────────────┘   │
└───────────────────────────┼─────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ UPS Provider │    │FedEx Provider│    │USPS Provider │
│              │    │   (Future)   │    │   (Future)   │
└──────┬───────┘    └──────────────┘    └──────────────┘
       │
       ├─── Request Mapper (Domain → UPS API)
       ├─── Response Mapper (UPS API → Domain)
       └─── Auth Manager (OAuth 2.0)
              │
              ├─── Token Acquisition
              ├─── Token Caching
              └─── Token Refresh
```

## Component Breakdown

### 1. Frontend Layer (App Router)

**Location**: `/app`

**Components**:
- **page.tsx**: Main UI with labeled form fields and connection testing
- **layout.tsx**: Root layout with metadata
- **components/NetworkBackground.tsx**: Animated background component
- **globals.css**: Global styles with Tailwind

**Features**:
- **Labeled Form Fields**: Clear labels for all address inputs (Street Address, City, State, ZIP Code, Country Code)
- **Demo Mode Banner**: Amber alert banner displayed when using mock data
- **Connection Test Tool**: Sidebar panel to test OAuth credentials independently
- **Real-time Feedback**: Loading states, success/error indicators
- **Rate Comparison**: Sorted rates with best rate highlighting

**Responsibilities**:
- User input collection and validation
- Rate display and comparison
- OAuth connection testing UI
- Demo mode status indication
- Error handling and user feedback
- Responsive design with dark theme

### 2. API Routes Layer

**Location**: `/app/api`

**Endpoints**:
- `POST /api/rates`: Get rates from specific carrier
- `POST /api/rates/shop`: Get rates from all carriers
- `GET /api/health`: Health check for all carriers
- `POST /api/test-connection`: Test OAuth credentials without full rate request

**Demo Mode Integration**:
All endpoints check `DEMO_MODE_ENABLED` flag:
- If true → return mock data from `lib/demo/mock-data.ts`
- If false → proceed with real API calls
- Response includes `_demo` and `_message` fields in demo mode

**Responsibilities**:
- Request parsing and validation
- Demo mode detection and routing
- Service layer orchestration
- Error transformation to HTTP responses
- Response formatting with demo indicators

### 3. Demo Mode Layer

**Location**: `/lib/demo`

**Purpose**: Provide realistic mock data for testing without UPS credentials

**Components**:
- **mock-data.ts**: Mock rate data generator

**Activation Conditions**:
```typescript
DEMO_MODE_ENABLED =
  UPS_CLIENT_ID === 'your_ups_client_id_here' ||
  !UPS_CLIENT_ID ||
  DEMO_MODE === 'true'
```

**Mock Data Provided**:
| Service | Price | Transit | Metadata |
|---------|-------|---------|----------|
| UPS Ground | $12.45 | 3 days | Standard |
| UPS 3 Day Select | $18.90 | 3 days | Guaranteed |
| UPS 2nd Day Air | $28.75 | 2 days | Guaranteed |
| UPS Next Day Air Saver | $45.20 | 1 day | End of Day |
| UPS Next Day Air | $62.50 | 1 day | 10:30 AM |

**Benefits**:
- Test UI without credentials
- Demonstrate functionality
- Faster development iteration
- Safe for demos and presentations
- No API rate limits

**Response Format**:
```json
{
  "rates": [...],
  "_demo": true,
  "_message": "Running in DEMO MODE - using mock data..."
}
```

### 4. Service Layer

**Location**: `/lib/services`

**CarrierService**:
- High-level business logic orchestration
- Input validation using Zod schemas
- Multi-carrier coordination
- Rate comparison and best rate selection

**Responsibilities**:
- Validate all inputs before processing
- Coordinate carrier operations
- Aggregate results from multiple carriers
- Transform domain models

### 5. Carrier Abstraction Layer

**Location**: `/lib/carriers`

#### ICarrier Interface

```typescript
interface ICarrier {
  getType(): CarrierType;
  getRates(request: RateRequest): Promise<RateResponse>;
  healthCheck(): Promise<boolean>;
}
```

#### Carrier Factory

**Pattern**: Factory Pattern

**Benefits**:
- Centralized carrier instantiation
- Easy to add new carriers
- Singleton pattern for carrier instances
- Configuration management

#### AuthenticatedCarrier Abstract Class

**Purpose**: Base class for carriers requiring OAuth

**Provides**:
- Common authentication logic
- Token management abstraction
- Consistent error handling

### 6. UPS Provider Implementation

**Location**: `/lib/carriers/ups`

**Components**:

1. **ups-provider.ts**: Main UPS integration
   - Extends AuthenticatedCarrier
   - Implements rate shopping
   - Handles UPS-specific errors

2. **mapper.ts**: Request/Response transformation
   - `mapRateRequestToUPS()`: Domain → UPS API
   - `mapUPSResponseToRateResponse()`: UPS API → Domain
   - Service level mapping

3. **types.ts**: UPS API type definitions
   - Separate from domain types
   - Based on UPS API documentation
   - Clear boundary between internal/external

### 7. Authentication Layer

**Location**: `/lib/auth`

**AuthManager**:
- OAuth 2.0 client-credentials flow
- Token acquisition via HTTP Basic Auth
- In-memory token caching
- Automatic token refresh
- Concurrent request handling

**Token Lifecycle**:
```
1. Client requests access token
2. AuthManager checks cache
   - Valid token? → Return immediately
   - No token? → Acquire new token
   - Expired token? → Refresh token
3. Token stored with expiry time
4. Buffer period (5 min) for refresh
```

### 8. Validation Layer

**Location**: `/lib/validation`

**Zod Schemas**:
- AddressSchema
- PackageSchema
- RateRequestSchema
- RateResponseSchema

**Benefits**:
- Runtime type checking
- Clear error messages
- Type inference for TypeScript
- Input sanitization

### 9. Error Handling Layer

**Location**: `/lib/errors`

**Error Hierarchy**:
```
CarrierError (base)
├── AuthenticationError (401)
├── ValidationError (400)
├── RateLimitError (429)
├── TimeoutError (408)
├── NetworkError (503)
├── MalformedResponseError (502)
├── CarrierAPIError (varies)
└── ConfigurationError (500)
```

**Benefits**:
- Structured error responses
- Consistent error handling
- Easy to add new error types
- HTTP status code mapping

## Data Flow

### Rate Request Flow

```
1. User submits form
   ↓
2. Frontend validates input
   ↓
3. POST /api/rates
   ↓
4. API route parses body
   ↓
5. Check DEMO_MODE_ENABLED
   │
   ├─ Demo Mode ON? → Return mock data (skip to step 13)
   │
   └─ Demo Mode OFF → Continue to step 6
       ↓
6. CarrierService.getRates()
   ↓
7. Zod validation
   ↓
8. CarrierFactory.createCarrier()
   ↓
9. UPSProvider.getRates()
   ↓
10. AuthManager.getAccessToken()
    │
    ├─ Cache hit? → Return token
    │
    └─ Cache miss? → Acquire new token
        ↓
11. mapRateRequestToUPS()
    ↓
12. HTTP POST to UPS API
    ↓
13. mapUPSResponseToRateResponse()
    ↓
14. Return normalized rates (+ demo flag if applicable)
    ↓
15. Frontend displays results (+ demo banner if demo mode)
```

### Connection Test Flow

```
1. User clicks "Test Connection" button
   ↓
2. POST /api/test-connection
   ↓
3. Check DEMO_MODE_ENABLED
   │
   ├─ Demo Mode ON? → Return success with demo flag
   │
   └─ Demo Mode OFF → Continue to step 4
       ↓
4. Load environment config
   ↓
5. Create AuthManager with UPS config
   ↓
6. Try authManager.getAccessToken()
   │
   ├─ Success? → Return success with token info
   │
   └─ Error? → Catch and classify error
       ↓
       ├─ 401? → INVALID_CREDENTIALS
       ├─ Timeout? → TIMEOUT
       ├─ Network? → NETWORK_ERROR
       └─ Other? → UNKNOWN_ERROR
           ↓
7. Return structured response to frontend
   ↓
8. UI displays success (green) or failure (red) indicator
   ↓
9. User sees: "Connected (demo/live)" or error message
```

### Error Flow

```
1. Error occurs (network, validation, etc.)
   ↓
2. Caught in try-catch
   ↓
3. Mapped to CarrierError subclass
   ↓
4. Bubbles up to API route
   ↓
5. handleError() transforms to HTTP response
   ↓
6. Client receives structured error
   ↓
7. UI displays user-friendly message
```

## Design Patterns Used

### 1. Factory Pattern
**Where**: CarrierFactory
**Why**: Centralized carrier creation, easy extensibility

### 2. Strategy Pattern
**Where**: ICarrier interface
**Why**: Pluggable carrier implementations

### 3. Singleton Pattern
**Where**: Carrier instances in factory
**Why**: Reuse carrier instances with cached auth

### 4. Adapter Pattern
**Where**: Mapper classes
**Why**: Translate between domain and external API formats

### 5. Template Method Pattern
**Where**: AuthenticatedCarrier base class
**Why**: Common auth logic with provider-specific implementations

### 6. Null Object Pattern (Demo Mode)
**Where**: Demo mode layer
**Why**: Provide valid mock responses without requiring real external dependencies

## Key Architectural Features

### Demo Mode Architecture

**Decision**: Built-in mock data layer activated by configuration
**Benefits**:
- Zero external dependencies for testing
- Faster development iteration
- Safe demonstration environment
- Consistent mock data across endpoints
- Easy to toggle on/off

**Implementation**:
```typescript
// Centralized detection
export const DEMO_MODE_ENABLED =
  process.env.UPS_CLIENT_ID === 'your_ups_client_id_here' ||
  !process.env.UPS_CLIENT_ID ||
  process.env.DEMO_MODE === 'true';

// Early return in API routes
if (DEMO_MODE_ENABLED) {
  return generateMockRates();
}
```

**Design Principle**: Fail gracefully with useful defaults rather than requiring configuration upfront

### Connection Testing Architecture

**Decision**: Separate endpoint for OAuth validation
**Benefits**:
- Test credentials without full rate request
- Faster feedback loop for setup
- Clear error messages for auth issues
- Independent of rate shopping logic

**Implementation**: Lightweight endpoint that only tests token acquisition

## Extensibility Examples

### Adding a New Carrier (FedEx)

1. **Create Provider**
```typescript
// lib/carriers/fedex/fedex-provider.ts
export class FedExProvider extends AuthenticatedCarrier {
  getType() { return CarrierType.FEDEX; }
  async getRates(request: RateRequest): Promise<RateResponse> {
    // FedEx implementation
  }
}
```

2. **Update Factory**
```typescript
// lib/carriers/carrier-factory.ts
case CarrierType.FEDEX:
  return new FedExProvider(this.getFedExConfig());
```

3. **Add Config**
```typescript
// lib/config/environment.ts
fedex: {
  clientId: process.env.FEDEX_CLIENT_ID,
  // ...
}
```

Done! No changes to existing code required.

### Adding a New Operation (Label Purchase)

1. **Extend Interface**
```typescript
interface ICarrier {
  // ... existing methods
  purchaseLabel(request: LabelRequest): Promise<LabelResponse>;
}
```

2. **Implement in Providers**
```typescript
async purchaseLabel(request: LabelRequest) {
  // UPS-specific label purchase
}
```

3. **Add API Route**
```typescript
// app/api/labels/route.ts
export async function POST(request: NextRequest) {
  // Label purchase logic
}
```

## Testing Architecture

### Unit Tests
- **Auth Manager**: Token lifecycle
- **Mappers**: Transformation logic
- **Validators**: Schema validation
- **Service Layer**: Business logic
- **Demo Mode**: Mock data generation

### Integration Tests
- **UPS Provider**: End-to-end with stubbed HTTP
- **API Routes**: Request/response handling (both demo and live modes)
- **Error Scenarios**: All error types
- **Connection Testing**: OAuth validation endpoint

### Demo Mode in Tests
All tests use stubbed HTTP responses, not real UPS API:
- Tests don't depend on demo mode flag
- HTTP layer is mocked regardless
- Tests verify both mock data quality and real API integration logic
- **48 tests passing** without requiring any credentials

### Test Structure
```
lib/
├── auth/
│   ├── auth-manager.ts
│   └── __tests__/
│       └── auth-manager.test.ts
├── carriers/
│   └── ups/
│       ├── ups-provider.ts
│       └── __tests__/
│           ├── ups-provider.integration.test.ts
│           └── mapper.test.ts
└── services/
    ├── carrier-service.ts
    └── __tests__/
        └── carrier-service.test.ts
```

## Configuration Management

**Environment Variables** → **Config Module** → **Application** → **Demo Mode Detection**

**Configuration Hierarchy**:
```
1. Environment variables (.env file)
2. loadEnvironmentConfig() with defaults
3. Demo mode auto-detection
4. Application runtime
```

**Demo Mode Configuration**:
```env
# Placeholder credentials trigger demo mode
UPS_CLIENT_ID=your_ups_client_id_here

# Or explicitly enable demo mode
DEMO_MODE=true

# Real credentials disable demo mode
UPS_CLIENT_ID=actual_ups_client_id
```

Benefits:
- Centralized configuration
- Type-safe config access
- Default values for development
- Easy to add new config
- **Graceful degradation to demo mode**
- **No credentials required to start**

## Security Considerations

1. **No Hardcoded Secrets**: All credentials via environment variables
2. **OAuth Token Caching**: Tokens never exposed to frontend
3. **Input Validation**: All inputs validated before processing
4. **Error Sanitization**: Internal errors not leaked to clients
5. **HTTPS Only**: Production should enforce HTTPS

## Performance Considerations

1. **Token Caching**: Reduces OAuth calls
2. **Concurrent Requests**: AuthManager handles concurrent token requests
3. **Lazy Loading**: Carriers created on-demand
4. **Response Streaming**: Could be added for large rate requests

## Scalability Considerations

**Current Limitations**:
- In-memory token cache (single instance only)
- No request queuing
- No rate limiting

**Production Improvements**:
- Redis for distributed token cache
- Message queue for async operations
- Load balancer for horizontal scaling
- CDN for static assets

## Monitoring & Observability

**Current State**: Console logging

**Production Needs**:
- Structured logging (Winston/Pino)
- Metrics (Prometheus/StatsD)
- Distributed tracing (OpenTelemetry)
- Error tracking (Sentry/Rollbar)
- Health checks (already implemented)

## Deployment Considerations

**Recommended Stack**:
- **Platform**: Vercel, AWS ECS, or Kubernetes
- **Database**: PostgreSQL (for rate history/analytics)
- **Cache**: Redis (for token sharing)
- **CDN**: Cloudflare or AWS CloudFront
- **Monitoring**: DataDog or New Relic

---

## Recent Architectural Enhancements

### Demo Mode Layer (New)
**Purpose**: Enable testing and demonstration without external dependencies

**Components Added**:
- `/lib/demo/mock-data.ts`: Mock rate generator
- Demo mode detection in all API routes
- Visual indicators in UI (banner, connection status)

**Impact**:
- Zero-configuration startup
- Faster development iteration
- Safe for public demos
- No UPS account required for testing

### Connection Testing Feature (New)
**Purpose**: Validate OAuth credentials independently

**Components Added**:
- `POST /api/test-connection`: Dedicated auth test endpoint
- Connection test UI component in sidebar
- Detailed error classification (401, 408, 503)

**Impact**:
- Faster debugging of auth issues
- Clear feedback on credential validity
- Independent of rate shopping logic
- Better developer experience

### Enhanced UI/UX (Updated)
**Improvements**:
- Labeled form fields (Street Address, City, State, etc.)
- Demo mode banner with clear messaging
- Connection test panel with visual indicators
- Animated network background
- Better error messaging

**Impact**:
- Improved usability
- Professional appearance
- Clear visual hierarchy
- Better accessibility

---

## Architecture Summary

This architecture balances **simplicity with extensibility**, making it easy to understand while allowing for future growth. The addition of **Demo Mode** and **Connection Testing** demonstrates the system's flexibility and developer-first approach, enabling immediate productivity without requiring external dependencies.

**Key Principles Maintained**:
1. ✅ Clean separation of concerns
2. ✅ Extensibility without modification
3. ✅ Transparent authentication
4. ✅ Robust error handling
5. ✅ Runtime validation
6. ✅ **Graceful degradation (new)**
7. ✅ **Zero-config startup (new)**
