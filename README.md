# Circle Bubble

A universal AI companion that lives on your device, understands what you're doing, and helps you in real time.

## Features

- **Floating Bubble Interface** - Beautiful animated orb that stays above your applications
- **AI Conversation** - Chat with multiple AI providers (OpenAI, Anthropic, Google, Groq, Local)
- **Voice Conversation** - Natural voice input/output with interruption support
- **Screen Awareness** - Understand your screen context with permission
- **Mistake Detection** - Identify errors in code, writing, and general usage
- **Proactive Suggestions** - Get helpful tips while you work
- **Task Execution** - AI agent that can perform authorized actions
- **Cross-Device Sync** - Continue tasks across devices
- **Privacy First** - Local processing, user-controlled permissions

## Tech Stack

### Frontend (Desktop)
- Electron 28
- React 18 + TypeScript
- Vite 5
- Tailwind CSS
- Framer Motion
- Three.js / React Three Fiber (3D bubble animation)
- Zustand (state management)

### Backend
- Node.js + Express + TypeScript
- MongoDB + Mongoose
- Redis (caching, rate limiting)
- Socket.IO (real-time)
- Winston (logging)

## Prerequisites

- Node.js 20+
- pnpm (recommended) or npm
- MongoDB 7+
- Redis 7+ (optional)

## Installation

```bash
# Clone the repository
git clone https://github.com/circlebubble/circle-bubble.git
cd circle-bubble

# Install frontend dependencies
pnpm install

# Install backend dependencies
cd backend && pnpm install && cd ..

# Copy environment file
cp .env.example .env
# Edit .env with your configuration
```

## Development

### Start all services (frontend + backend)

```bash
# Terminal 1: Start backend
pnpm backend:dev

# Terminal 2: Start frontend (Electron + Vite)
pnpm dev
```

### Individual commands

```bash
# Frontend only
pnpm dev:vite          # Vite dev server
pnpm dev:electron      # Electron app (requires Vite running)

# Backend only
pnpm backend:dev       # Backend with hot reload
pnpm backend:build     # Build backend
pnpm backend:start     # Run built backend

# Building
pnpm build             # Build everything
pnpm build:renderer    # Build frontend only
pnpm build:main        # Build Electron main process
pnpm build:preload     # Build preload script

# Testing
pnpm test              # Unit tests
pnpm test:ui           # Test UI
pnpm test:e2e          # E2E tests with Playwright

# Database
pnpm db:migrate        # Run migrations
pnpm db:seed           # Seed database
```

## Building for Production

```bash
# Build all
pnpm build

# The built Electron app will be in dist/electron/
# Platform-specific builds:
# - macOS: .dmg and .zip
# - Windows: .nsis installer and .portable
# - Linux: .AppImage and .deb
```

## Project Structure

```
circle-bubble/
├── src/
│   ├── main/              # Electron main process
│   │   └── main.ts        # Main entry point
│   ├── preload/           # Electron preload script
│   │   └── preload.ts     # Secure IPC bridge
│   ├── renderer/          # React frontend
│   │   ├── components/    # React components
│   │   ├── stores/        # Zustand stores
│   │   ├── styles/        # Global styles
│   │   ├── utils/         # Utilities
│   │   └── main.tsx       # Renderer entry
│   └── shared/            # Shared types
│       └── types.ts       # TypeScript interfaces
├── backend/
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── models/        # Mongoose models
│   │   ├── middleware/    # Express middleware
│   │   ├── services/      # Business logic
│   │   ├── config/        # Configuration
│   │   └── index.ts       # Backend entry
│   └── tests/             # Backend tests
├── public/                # Static assets
├── dist/                  # Build output
└── docs/                  # Documentation
```

## Configuration

Key environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | Backend port | `3001` |
| `MONGODB_URI` | MongoDB connection | `mongodb://localhost:27017/circlebubble` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret | Required |
| `OPENAI_API_KEY` | OpenAI API key | Optional |
| `ANTHROPIC_API_KEY` | Anthropic API key | Optional |
| `GOOGLE_API_KEY` | Google API key | Optional |
| `GROQ_API_KEY` | Groq API key | Optional |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout

### Conversations
- `GET /api/conversations` - List conversations
- `POST /api/conversations` - Create conversation
- `GET /api/conversations/:id` - Get conversation
- `PATCH /api/conversations/:id` - Update conversation
- `DELETE /api/conversations/:id` - Delete conversation
- `POST /api/conversations/:id/messages` - Add message
- `DELETE /api/conversations/:id/messages/:messageId` - Delete message

### AI
- `POST /api/ai/chat` - Chat completion
- `POST /api/ai/screen/analyze` - Analyze screenshot
- `POST /api/ai/voice/session` - Create voice session
- `GET /api/ai/models` - List available models

### Agent
- `POST /api/agent/plan` - Plan a task
- `POST /api/agent/execute` - Execute task
- `POST /api/agent/stop` - Stop task
- `GET /api/agent/tasks` - List tasks
- `GET /api/agent/tasks/:id` - Get task

### Memory
- `GET /api/memory` - List memories
- `POST /api/memory` - Create memory
- `GET /api/memory/:id` - Get memory
- `PATCH /api/memory/:id` - Update memory
- `DELETE /api/memory/:id` - Delete memory

### Devices
- `GET /api/devices` - List devices
- `POST /api/devices/register` - Register device
- `PATCH /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Revoke device

### Files
- `POST /api/files/upload` - Upload file
- `POST /api/files/records` - Create file record
- `GET /api/files/:id` - Get file info
- `GET /api/files/:id/download` - Download file
- `DELETE /api/files/:id` - Delete file

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘⇧Space` | Toggle assistant panel |
| `⌘⇧B` | Show bubble and panel |
| `⌘⇧V` | Voice input (when panel open) |
| `⌘⇧S` | Screen capture (when panel open) |

## Security

- Context isolation enabled
- Node.js integration disabled in renderer
- Secure preload bridge for IPC
- Content Security Policy enforced
- All API keys stored server-side only
- Rate limiting on all endpoints
- Input validation with Zod
- Helmet.js for HTTP headers

## Privacy

- Screen capture only with explicit user permission
- No continuous monitoring without consent
- Local-first processing when possible
- User controls all data retention
- Export/delete all data anytime
- No analytics by default

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `pnpm test && pnpm test:e2e`
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Roadmap

- [ ] Phase 1: Working desktop bubble ✓
- [ ] Phase 2: AI conversation
- [ ] Phase 3: Voice conversation
- [ ] Phase 4: Screen intelligence
- [ ] Phase 5: AI agent & task execution
- [ ] Phase 6: Backend & memory
- [ ] Phase 7: Cross-platform (Windows, Android, iOS)

## Support

- Documentation: https://docs.circlebubble.app
- Issues: https://github.com/circlebubble/circle-bubble/issues
- Discussions: https://github.com/circlebubble/circle-bubble/discussions