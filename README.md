# Perintölaskuri - Finnish Inheritance Calculator

A Next.js web application for calculating inheritance distribution according to Finnish law (Perintökaari 40/1965).

## Features

- **Complete Finnish Inheritance Law Implementation**
  - Parentela system (three tiers of inheritance)
  - Representation rights (sijaantulo)
  - Spouse's rights and protection
  - Forced share (lakiosa) calculations

- **Case Management**
  - Create and manage multiple inheritance cases
  - Add deceased person details
  - Add relatives with proper relationship types
  - Manage estate assets and debts

- **Switchable Data Layer**
  - Abstract repository pattern
  - IndexedDB backend (works offline)
  - Easy to add new backends (REST API, etc.)

- **Bilingual Support**
  - Finnish UI with English explanations
  - Clear explanations of calculations

## Finnish Inheritance Law Overview

### Parentela System

1. **First Parentela (Rintaperilliset)**: Children and their descendants
2. **Second Parentela**: Parents, then siblings and their descendants
3. **Third Parentela**: Grandparents, then aunts/uncles
   - **Note**: Cousins do NOT inherit in Finland

### Spouse's Position
- If children exist: Spouse has right to remain in shared home but doesn't inherit
- If no children: Spouse inherits everything

### Forced Share (Lakiosa)
- Direct descendants are entitled to 50% of their statutory share
- Cannot be overridden by will
- Must be claimed within 6 months

## Technology Stack

- **Next.js 14** with App Router
- **TypeScript** for type safety
- **IndexedDB** (via idb library) for local storage
- **React** for UI components
- **Zod** for validation (optional)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Development

```bash
# Type checking
npm run type-check

# Linting
npm run lint
```

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── cases/             # Case management pages
│   │   ├── [id]/          # Individual case page
│   │   └── new/           # Create new case
│   ├── info/              # Information about Finnish law
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── components/            # React components
│   ├── AssetForm.tsx      # Asset/debt form
│   ├── CalculationResults.tsx
│   ├── PersonForm.tsx     # Person form
│   └── RelativeForm.tsx   # Relative form
├── hooks/                 # Custom React hooks
└── lib/
    ├── db/               # Database layer
    │   ├── DataLayerContext.tsx
    │   └── indexeddb.ts  # IndexedDB implementation
    ├── repositories/     # Repository interfaces
    │   └── interfaces.ts
    ├── services/         # Business logic
    │   └── inheritance-calculator.ts
    └── types/            # TypeScript types
        └── index.ts
```

## Architecture

### Data Layer Abstraction

The application uses a repository pattern that allows switching backends:

```typescript
interface IDataLayer {
  initialize(): Promise<void>;
  getUnitOfWork(): IUnitOfWork;
  close(): Promise<void>;
}

interface IUnitOfWork {
  persons: IPersonRepository;
  relationships: IRelationshipRepository;
  assets: IAssetRepository;
  wills: IWillRepository;
  cases: ICaseRepository;
  calculations: ICalculationRepository;
}
```

To add a new backend:
1. Implement the `IDataLayer` interface
2. Implement all repository interfaces
3. Update `DataLayerContext` to use your implementation

### Inheritance Calculation Engine

The `FinnishInheritanceCalculator` class implements the complete Finnish inheritance law:

- Identifies heirs by parentela
- Calculates representation (sijaantulo)
- Handles spouse's special position
- Calculates forced shares (lakiosa)
- Provides detailed explanations

## Legal Disclaimer

This calculator is for informational purposes only. For complex inheritance cases, please consult a qualified lawyer. The calculations are based on Finnish Inheritance Code (Perintökaari 40/1965) but may not cover all edge cases.

## License

MIT
