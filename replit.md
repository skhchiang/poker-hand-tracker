# Poker Hand Tracker

## Overview

Poker Hand Tracker is a single-page web application designed for poker game hosts to track cash game results on a hand-by-hand basis. The application provides a spreadsheet-inspired, utilitarian interface where hosts can add players, record buy-ins, log individual hand results, and view live-calculated totals and profit/loss metrics. The app also supports saving game sessions to a PostgreSQL database for historical review.

The application is built as a full-stack React application with an Express backend, featuring real-time calculation updates and a clean, functional design that prioritizes data entry efficiency over visual decoration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18+ with TypeScript using functional components and hooks (useState, useEffect, useMemo, useCallback)

**Routing**: Wouter for lightweight client-side routing with three main routes:
- `/` - Main ledger interface
- `/history` - List of saved game sessions
- `/game/:id` - Detailed view of a specific saved game

**State Management**: Component-level React state without external state management libraries. Key state structures include:
- `players`: Array of player names
- `hands`: Array of hand/buy-in objects with type discrimination
- `buyIns`: Record mapping player names to initial buy-in amounts
- Computed totals calculated on-the-fly using useMemo for performance

**UI Components**: Shadcn UI component library (Radix UI primitives) configured with the "new-york" style preset, using Tailwind CSS for styling with custom HSL-based color variables

**Design Philosophy**: Spreadsheet-inspired utilitarian design with:
- Single-column layout without navigation menus
- Grid-based table structure with clear cell boundaries
- Minimal visual decoration focused on functional clarity
- System font stack for typography
- Instant, frictionless data entry for live game tracking

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js

**API Design**: RESTful API with JSON responses:
- `GET /api/games` - Retrieve all game sessions
- `GET /api/games/:id` - Retrieve specific game session with full state
- `POST /api/games` - Save new game session
- `DELETE /api/games/:id` - Delete game session

**Request Validation**: Zod schemas for type-safe request validation (saveGameSchema validates title and finalState structure)

**Build Process**: Custom esbuild-based server bundling with selective dependency allowlisting to reduce cold start times by minimizing file system syscalls

**Development**: Vite development server with HMR (Hot Module Replacement) running in middleware mode alongside Express

### Data Storage

**Database**: PostgreSQL accessed via Neon serverless driver (@neondatabase/serverless)

**ORM**: Drizzle ORM with type-safe schema definitions and query builders

**Schema Design**:
- `game_sessions` table: Stores session metadata (id, title, created_at timestamp)
- `game_data` table: Stores complete game state as JSONB with foreign key to sessions (ON DELETE CASCADE)
- Separation allows efficient session listing while deferring full state loading

**Data Model**: Game state stored as structured JSONB containing:
- `players`: Array of player names
- `buyIns`: Player buy-in amounts
- `hands`: Array of hand objects with type ("hand" or "buy-in") and per-player results
- `totals`: Calculated total net amounts per player
- `profitLoss`: Net profit/loss excluding buy-ins
- `sessionStartTime`: ISO timestamp string

**Storage Abstraction**: IStorage interface with MemStorage in-memory implementation for development/testing (though production uses database storage directly)

### Key Features & Logic

**Hand Balancing**: Each hand row calculates the sum of all player results with visual validation (red text if sum ≠ 0 for zero-sum games)

**Universal Buy-in**: Single input field to set initial buy-in amount for all current players simultaneously

**Top-up Support**: Ability to add additional buy-in rows mid-game to track players adding chips to their stack

**Live Calculations**:
- Total Net: Buy-ins + all hand results (including top-ups)
- Net Profit/Loss: Hand results only (excluding buy-ins and top-ups)
- Recalculated on every state change using React hooks

**Session Timestamp**: Game creation time captured on component mount and displayed in header

**Game Persistence**: Save complete game state with custom title, view saved games list with player names and dates, access detailed read-only views of past games

### External Dependencies

**UI & Styling**:
- Radix UI primitives (@radix-ui/*) - 20+ accessible headless component packages
- Tailwind CSS with PostCSS for utility-first styling
- class-variance-authority & clsx for conditional class name management

**Data Fetching & Caching**:
- TanStack Query (@tanstack/react-query) for server state management with aggressive caching (staleTime: Infinity)

**Form Handling**:
- React Hook Form with @hookform/resolvers for form state management
- Zod for runtime schema validation and TypeScript type inference
- drizzle-zod for generating Zod schemas from database schema

**Database & Backend**:
- PostgreSQL via Neon serverless (@neondatabase/serverless)
- Drizzle ORM (drizzle-orm) with drizzle-kit for migrations
- Express.js with cors, express-session, connect-pg-simple for session storage

**Date Handling**:
- date-fns for date formatting and manipulation

**Build Tools**:
- Vite for frontend bundling and dev server
- esbuild for server-side bundling
- tsx for TypeScript execution in development

**Development Tools** (Replit-specific):
- @replit/vite-plugin-runtime-error-modal
- @replit/vite-plugin-cartographer
- @replit/vite-plugin-dev-banner

**Additional Libraries**:
- wouter for client-side routing
- lucide-react for icons
- embla-carousel-react for carousel functionality (available but unused in core features)

**Configuration Notes**:
- TypeScript with strict mode enabled
- Module resolution set to "bundler"
- Path aliases: @/ for client/src, @shared/ for shared types
- Environment variable DATABASE_URL required for database connection