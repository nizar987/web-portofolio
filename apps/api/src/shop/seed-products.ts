// The apps the shop launched with; seeded into an empty database on first run, then managed in the CMS.
export const seedProducts = [
  {
    "slug": "taskwidget",
    "name": "TaskWidget",
    "price": 99000,
    "period": "one-time",
    "license": "Lifetime license · 1 Mac",
    "summary": "macOS menu-bar task manager with desktop widgets and a quick-capture hotkey.",
    "description": "A native macOS task manager in the menu bar, with small, medium, and large desktop widgets, a calendar, weekly reports, and a global ⌥Space quick capture.\n\nQuick capture parses tags, priority, and dates inline — e.g. “Fix bug #wms !high besok”.\n\nA small local Rust server on 127.0.0.1 keeps all data on-device.\n\nShips an MCP server so AI assistants can read and update tasks.",
    "status": "in_development"
  },
  {
    "slug": "labelforge",
    "name": "LabelForge",
    "price": 149000,
    "period": "month",
    "license": "1 organization · unlimited labels",
    "summary": "Drag-and-drop barcode label designer that prints straight to thermal printers.",
    "description": "A web take on ZebraDesigner: design custom barcode labels on a canvas, then print them precisely to Zebra-class thermal printers via ZPL or export to PDF and PNG. Multi-tenant, with organizations, templates, print jobs, and free/premium billing.\n\nCanvas editor with PDF, PNG, and ZPL export; the ZPL generator is unit-tested.\n\nNestJS + Prisma backend with organizations, audit logs, and AI usage tracking.\n\nSeparate SvelteKit admin panel to onboard organizations, users, and billing plans.",
    "status": "in_development"
  },
  {
    "slug": "kasirpintar",
    "name": "KasirPintar.AI",
    "price": 199000,
    "period": "month",
    "license": "1 store · cashier web + mobile app",
    "summary": "Point-of-sale for Indonesian retail, from a single warung to multi-branch stores.",
    "description": "A POS platform designed to scale from a one-counter warung to multi-branch retail chains, combining checkout and payments with AI-generated sales insight.\n\nCashier web app for desktop and tablet.\n\nFlutter mobile app for customer ordering and payment.\n\nGo backend shared by both clients, with AI insight on sales data.",
    "status": "in_development"
  },
  {
    "slug": "kelolain",
    "name": "Kelolain",
    "price": 29000,
    "period": "month",
    "license": "1 account · unlimited receipt scans",
    "summary": "Personal finance app that logs spending by scanning receipts.",
    "description": "A mobile finance tracker that removes manual entry: snap a receipt and AI extracts the items and prices into categorized transactions, then ask the built-in AI chat about your spending.\n\nReceipt OCR with automatic item and price extraction.\n\nAI financial chat that answers questions about the user's own transactions.\n\nGo Fiber API with MariaDB, Redis, and MinIO object storage; Flutter client.",
    "status": "in_development"
  },
  {
    "slug": "ai-video-clipper",
    "name": "AI Video Clipper",
    "price": 129000,
    "period": "month",
    "license": "1 account · 20 hours of video",
    "summary": "Turns long videos into vertical short clips with AI-picked hooks.",
    "description": "Upload a long podcast, livestream, or tutorial and pick a genre. The pipeline finds the strongest hooks for that genre and exports ready-to-post vertical clips for TikTok, Reels, and Shorts.\n\nPipeline: transcription → genre-aware hook analysis → cutting → subtitles → export.\n\nCelery workers run heavy render jobs outside the API request cycle.\n\nMVP target: a 60-minute video becomes upload-ready clips in under 15 minutes.",
    "status": "in_development"
  },
  {
    "slug": "agent-platform",
    "name": "Agent Platform",
    "price": 249000,
    "period": "one-time",
    "license": "Lifetime license · 1 device",
    "summary": "Local-first desktop app for building teams of collaborating AI agents.",
    "description": "Create specialized AI agents with their own prompts and tools, connect them to any Anthropic-, OpenAI-, or Gemini-compatible provider, and let them collaborate — with data kept on your machine.\n\nUnlimited agents with custom system prompts, avatars, and tool configurations.\n\nProvider-agnostic: works with Anthropic, OpenAI, and Gemini-compatible APIs.\n\nLocal-first storage, plus built-in notes and task APIs.",
    "status": "in_development"
  }
];
