# PitchCraft Pro

Professional AI Demo Video Generator. Built with Next.js, Convex, and n8n.

## Architecture

- **Frontend**: Next.js 14, Tailwind CSS, Lucide React
- **Backend/DB**: Convex
- **Auth**: Clerk
- **AI Orchestration**: n8n

## Setup

1.  **Install dependencies**:
    ```bash
    npm install
    ```

2.  **Environment Variables**:
    Create `.env.local` with:
    ```
    CONVEX_DEPLOYMENT=...
    NEXT_PUBLIC_CONVEX_URL=...
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
    CLERK_SECRET_KEY=...
    NEXT_PUBLIC_N8N_WEBHOOK=... (Your n8n webhook URL)
    ```

3.  **Run Development Servers**:
    ```bash
    npx convex dev
    npm run dev
    ```

4.  **Import n8n Workflow**:
    - Import `n8n_workflow.json` into your n8n instance.
    - Set up credentials for OpenAI, ElevenLabs, HeyGen, and Shotstack in n8n.
    - Update the webhook URL in `.env.local`.

## Features

- Multi-step project wizard.
- Real-time status updates via Webhooks.
- Integration ready for:
    - OpenAI (Code Analysis)
    - ElevenLabs (Voice Cloning)
    - HeyGen (Avatars)
    - Shotstack (Video Editing)
