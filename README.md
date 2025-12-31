# NicheConnect - Community Social Platform

A vibrant, full-stack social media platform built with a playful Memphis-inspired design aesthetic. NicheConnect enables users to create profiles, share posts, engage in discussions, and discover niche communities.

## 🎨 Design Philosophy

NicheConnect features a bold Memphis design system with:
- **Soft peach background** for a warm, welcoming feel
- **Pastel color palette**: mint, lilac, yellow, coral, and sky blue
- **Bold, uppercase typography** with subtle drop shadows
- **Geometric primitives**: circles, triangles, and rectangles scattered throughout
- **Black accents**: dots, diamonds, and lines for contrast and rhythm
- **Energetic, whimsical vibe** perfect for creative communities

## ✨ Features

### User Management
- OAuth-based authentication via Manus
- User profiles with bio and avatar support
- Profile customization

### Posts & Content
- Create posts with text and image support
- Rich content editing
- Post discovery and search
- User feed with chronological ordering

### Community Engagement
- Comment and reply system for discussions
- Nested comment threads
- Like/reaction system for posts and comments
- Real-time engagement metrics

### Communities
- Create and discover niche communities
- Community membership management
- Community-specific post feeds
- Community search and discovery

### Search & Discovery
- Full-text search for posts
- Community discovery and search
- Trending communities sidebar
- Personalized feed

## 🛠 Tech Stack

### Frontend
- **React 19** with TypeScript
- **Tailwind CSS 4** for styling
- **Vite** for fast development and building
- **tRPC** for end-to-end type-safe API calls
- **Wouter** for lightweight routing
- **Lucide React** for icons
- **shadcn/ui** components for consistency

### Backend
- **Express.js** for HTTP server
- **tRPC** for type-safe RPC procedures
- **Drizzle ORM** for database operations
- **MySQL/TiDB** for data persistence
- **Manus OAuth** for authentication

### Testing & Quality
- **Vitest** for unit testing
- **TypeScript** for type safety
- Comprehensive test coverage (21+ tests)

## 🚀 Getting Started

### Prerequisites
- Node.js 22+
- pnpm package manager
- MySQL/TiDB database

### Installation

```bash
# Install dependencies
pnpm install

# Set up database
pnpm db:push

# Start development server
pnpm dev
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
# Build frontend and backend
pnpm build

# Start production server
pnpm start
```

## 📁 Project Structure

```
niche_connect/
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable UI components
│   │   ├── lib/           # tRPC client setup
│   │   ├── App.tsx        # Main app component
│   │   └── index.css      # Memphis design system
│   └── public/            # Static assets
├── server/                # Express backend
│   ├── routers.ts         # tRPC procedure definitions
│   ├── db.ts              # Database queries
│   └── _core/             # Core server infrastructure
├── drizzle/               # Database schema & migrations
│   └── schema.ts          # Table definitions
├── shared/                # Shared types and constants
└── storage/               # S3 file storage helpers
```

## 🧪 Testing

Run the comprehensive test suite:

```bash
pnpm test
```

Tests cover:
- Post CRUD operations
- Comment system
- Reaction/like system
- Community management
- User profiles
- Database operations

## 🎯 Core Procedures

### Posts
- `post.create` - Create a new post
- `post.getById` - Retrieve a specific post
- `post.getFeed` - Get chronological feed
- `post.getByCommunity` - Posts in a community
- `post.getByUser` - User's posts
- `post.search` - Full-text search
- `post.update` - Edit post
- `post.delete` - Remove post

### Comments
- `comment.create` - Add comment or reply
- `comment.getByPost` - Thread comments
- `comment.getReplies` - Nested replies
- `comment.update` - Edit comment
- `comment.delete` - Remove comment

### Reactions
- `reaction.add` - Like or react
- `reaction.remove` - Unlike
- `reaction.hasReacted` - Check user reaction

### Communities
- `community.create` - Start community
- `community.getBySlug` - Fetch by identifier
- `community.search` - Find communities
- `community.getAll` - Browse all
- `community.join` - Join community
- `community.leave` - Leave community

## 🔐 Authentication

NicheConnect uses Manus OAuth for secure authentication. Users can:
- Sign in with their Manus account
- Maintain persistent sessions
- Access protected procedures with authentication

## 📝 Environment Variables

Key environment variables (auto-injected by Manus):
- `DATABASE_URL` - MySQL connection string
- `JWT_SECRET` - Session signing secret
- `VITE_APP_ID` - OAuth application ID
- `OAUTH_SERVER_URL` - OAuth provider URL

## 🎨 Customizing the Design

The Memphis design system is defined in `client/src/index.css`:

```css
/* Pastel color palette */
--primary: oklch(0.85 0.15 160);     /* Mint */
--secondary: oklch(0.75 0.12 310);   /* Lilac */
--accent: oklch(0.92 0.18 100);      /* Yellow */

/* Typography */
font-family: 'Poppins', sans-serif;  /* Bold headings */
font-family: 'Inter', sans-serif;    /* Body text */
```

Modify these variables to adjust colors, or edit component classes like `.memphis-card`, `.btn-primary`, etc.

## 🚀 Deployment

NicheConnect is ready for deployment on Manus or any Node.js hosting platform:

1. Build the project: `pnpm build`
2. Deploy the `dist/` directory
3. Set environment variables on your hosting platform
4. Start with: `pnpm start`

## 📚 API Documentation

All procedures are type-safe through tRPC. Frontend usage:

```typescript
// Query data
const { data, isLoading } = trpc.post.getFeed.useQuery({ limit: 20 });

// Mutate data
const mutation = trpc.post.create.useMutation();
await mutation.mutateAsync({
  title: "My Post",
  content: "Content here"
});
```

## 🤝 Contributing

This is a full-stack template ready for extension. To add features:

1. Update schema in `drizzle/schema.ts`
2. Run `pnpm db:push` to migrate
3. Add database helpers in `server/db.ts`
4. Create tRPC procedures in `server/routers.ts`
5. Build UI components in `client/src/pages/` or `client/src/components/`
6. Write tests in `server/*.test.ts`

## 📄 License

MIT - Feel free to use this template for your projects!

## 🎉 What's Next?

Potential enhancements:
- **Direct messaging** between users
- **Notifications system** for engagement
- **User profiles** with follower/following
- **Content moderation** and reporting
- **Analytics dashboard** for community insights
- **Mobile app** with React Native
- **Real-time updates** with WebSockets

---

Built with ❤️ using React, Express, and Manus
