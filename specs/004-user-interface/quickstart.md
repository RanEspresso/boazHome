# Quickstart: User Interface Development

**Feature**: 004-user-interface
**Date**: 2026-01-08
**Purpose**: Step-by-step guide to set up and run the frontend development environment

## Prerequisites

- **Node.js**: v18+ or v20+ (LTS recommended)
- **npm**: v9+ (comes with Node.js)
- **Backend running**: The server from Milestones 1-3 must be operational
- **PostgreSQL**: Database with issues table (set up in Milestone 1)

Verify your environment:
```bash
node --version   # v18.x or v20.x
npm --version    # 9.x or 10.x
```

## Step 1: Backend Setup (if not already running)

The frontend needs the backend API running on port 3000.

```bash
# From project root
cd server

# Install dependencies (if not done)
npm install

# Configure environment (copy from example)
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# Start the backend
npm run dev
```

Verify backend is running:
```bash
curl http://localhost:3000/health
# Expected: {"status":"ok","database":"connected"}
```

## Step 2: Create Frontend Project

```bash
# From project root (not inside server/)
cd /path/to/espresso

# Create frontend directory with Vite
npm create vite@latest frontend -- --template react-ts

# Navigate to frontend
cd frontend

# Install dependencies
npm install
```

## Step 3: Install Required Dependencies

```bash
# Core dependencies
npm install react-hook-form @hookform/resolvers zod
npm install lucide-react
npm install class-variance-authority clsx tailwind-merge

# Radix UI primitives (for shadcn/ui)
npm install @radix-ui/react-dialog @radix-ui/react-select
npm install @radix-ui/react-alert-dialog @radix-ui/react-slot
npm install @radix-ui/react-label @radix-ui/react-toast

# Dev dependencies
npm install -D tailwindcss postcss autoprefixer
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

## Step 4: Configure Tailwind CSS

Initialize Tailwind:
```bash
npx tailwindcss init -p
```

Update `tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
}
```

Update `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

## Step 5: Configure shadcn/ui

Create `components.json` at frontend root:
```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.js",
    "css": "src/index.css",
    "baseColor": "slate",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

Update `tsconfig.json` to add path aliases:
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

Update `vite.config.ts` for path aliases:
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/issues': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
```

Create `src/lib/utils.ts`:
```typescript
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

## Step 6: Add shadcn/ui Components

Use the shadcn CLI to add components:
```bash
# Initialize shadcn (if not already done via components.json)
npx shadcn-ui@latest init

# Add required components
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add form
npx shadcn-ui@latest add input
npx shadcn-ui@latest add textarea
npx shadcn-ui@latest add select
npx shadcn-ui@latest add table
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add alert-dialog
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add label
```

## Step 7: Start Development Server

```bash
# In frontend directory
npm run dev
```

This starts Vite on `http://localhost:5173`. The proxy configuration forwards API requests to the backend on port 3000.

## Step 8: Verify Setup

1. Open `http://localhost:5173` in browser
2. Check browser DevTools console for errors
3. Verify Tailwind styles are applied (check if CSS classes work)
4. Test API proxy by adding temporary code:
   ```typescript
   // In App.tsx
   useEffect(() => {
     fetch('/health')
       .then(res => res.json())
       .then(console.log)
       .catch(console.error);
   }, []);
   ```

## Directory Structure After Setup

```
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
├── components.json
├── postcss.config.js
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── components/
    │   └── ui/           # shadcn components added here
    │       ├── button.tsx
    │       ├── card.tsx
    │       ├── dialog.tsx
    │       └── ...
    ├── lib/
    │   └── utils.ts      # cn() helper
    └── vite-env.d.ts
```

## Common Commands

```bash
# Development
npm run dev           # Start dev server (port 5173)

# Build
npm run build         # Build for production
npm run preview       # Preview production build

# Testing
npm run test          # Run Vitest tests
npm run test:ui       # Run tests with UI

# Linting
npm run lint          # Run ESLint
```

## Production Build & Deployment

```bash
# Build the frontend
cd frontend
npm run build

# Copy to server's public directory
mkdir -p ../server/public
cp -r dist/* ../server/public/

# Server needs to serve static files:
# In server/src/app.js, add:
# app.use(express.static('public'));
# app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../public/index.html')));
```

## Troubleshooting

### Issue: CORS errors when fetching API
- Ensure Vite proxy is configured correctly in `vite.config.ts`
- Verify backend is running on port 3000

### Issue: Tailwind styles not applying
- Check that `index.css` is imported in `main.tsx`
- Verify `content` paths in `tailwind.config.js` match your file structure

### Issue: Path aliases not resolving
- Ensure both `tsconfig.json` and `vite.config.ts` have matching alias configuration
- Restart the dev server after config changes

### Issue: shadcn components not found
- Run `npx shadcn-ui@latest add [component]` to install
- Check components are in `src/components/ui/`

### Issue: TypeScript errors with React
- Install types: `npm install -D @types/react @types/react-dom`
- Ensure `tsconfig.json` includes proper JSX settings
