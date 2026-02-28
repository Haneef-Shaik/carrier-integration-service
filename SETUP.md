# Quick Setup Guide

## Prerequisites
- Node.js v18.0.0 or higher
- npm or yarn

## Installation Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

**Note:** Default test credentials are already set in the code. You don't need real UPS API credentials for development and testing.

### 3. Verify Installation
```bash
# Type check
npm run type-check

# Run tests
npm test

# Build for production
npm run build
```

### 4. Start Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm test` | Run test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint` | Lint codebase |
| `npm run type-check` | TypeScript type checking |

## Testing the Application

### Option 1: Using the UI
1. Start the dev server: `npm run dev`
2. Open [http://localhost:3000](http://localhost:3000)
3. Fill in the rate request form with sample data
4. Click "Get Shipping Rates"
5. View the results

### Option 2: Using API Directly

**Get rates from UPS:**
```bash
curl -X POST http://localhost:3000/api/rates \
  -H "Content-Type: application/json" \
  -d '{
    "origin": {
      "street1": "123 Main St",
      "city": "New York",
      "state": "NY",
      "postalCode": "10001",
  ountry": "US"
    },
    "destination": {
      "street1": "456 Market St",
      "city": "San Francisco",
      "state": "CA",
      "postalCode": "94102",
      "country": "US"
    },
    "packages": [{
      "length": 12,
      "width": 8,
      "height": 6,
      "weight": 10,
      "dimensionUnit": "IN",
      "weightUnit": "LBS"
    }]
  }'
```

**Health check:**
```bash
curl http://localhost:3000/api/health
```

### Option 3: Run Tests
```bash
npm test
```

All tests use stubbed HTTP responses, so no actual API calls are made.

## Project Structure Overview

```
carrier-integration-service/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   │   ├── rates/        # Rate shopping endpoints
│   │   └── health/       # Health check
│   ├── page.tsx          # Main UI
│   └── layout.tsx        # Root layout
├── lib/                   # Core business logic
│   ├── auth/             # OAuth authentication
│   ├── carriers/         # Carrier integrations
│   │   ├── ups/         # UPS implementation
│   │   └── carrier-factory.ts
│   ├── services/         # Service layer
│   ├── types/            # Domain models
│   ├── validation/       # Input validation
│   ├── errors/           # Error handling
│   └── config/           # Configuration
└── docs/                  # Documentation
```

## Common Issues & Solutions

### Issue: Tests failing
**Solution:** Run `npm install` to ensure all dependencies are installed.

### Issue: TypeScript errors
**Solution:** Run `npm run type-check` to see detailed errors.

### Issue: Port 3000 already in use
**Solution:** Kill the process using port 3000 or set a different port:
```bash
PORT=3001 npm run dev
```

### Issue: Build fails
**Solution:**
1. Clear Next.js cache: `rm -rf .next`
2. Rebuild: `npm run build`

## Next Steps

1. ✅ Review the [README.md](README.md) for comprehensive documentation
2. ✅ Check [ARCHITECTURE.md](ARCHITECTURE.md) for detailed architecture overview
3. ✅ Explore the test files to understand the testing strategy
4. ✅ Try adding a new carrier (see README for instructions)

## Test Coverage

Current test coverage:
- ✅ Auth Manager: Token lifecycle, caching, error handling
- ✅ UPS Mapper: Request/response transformation
- ✅ UPS Provider: End-to-end integration with stubbed HTTP
- ✅ Carrier Service: Input validation, orchestration

Run `npm run test:coverage` to see detailed coverage report.

## Production Deployment

For production deployment:

1. **Environment Variables**
   - Set real UPS credentials in production environment
   - Configure timeout and refresh buffer values
   - Set `NODE_ENV=production`

2. **Build & Deploy**
   ```bash
   npm run build
   npm start
   ```

3. **Recommended Platforms**
   - Vercel (easiest, native Next.js support)
   - AWS ECS/Fargate
   - Google Cloud Run
   - Kubernetes

4. **Production Enhancements**
   - Add Redis for distributed token caching
   - Implement rate limiting
   - Add structured logging
   - Set up monitoring and alerts
   - Configure HTTPS/SSL

## Support

For issues or questions:
1. Check the [README.md](README.md) for detailed documentation
2. Review test files for usage examples
3. Check the PRD in [docs/prd.md](docs/prd.md) for requirements

---

**Ready to build amazing carrier integrations! 🚀**
