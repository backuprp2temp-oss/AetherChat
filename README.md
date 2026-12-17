# AetherChat

A fast, zero-infrastructure, bring-your-own-key AI client for **Groq** and **OpenRouter**, built with **React 19**, **Vite**, **Tailwind CSS**, and **Framer Motion**. Your API keys, conversations, transcriptions, and generated speech stay entirely in your browser.

## Features

* **Multi-Provider Streaming Chat**: Connect a **Groq** key, an **OpenRouter** key, or both—with real-time token streaming, abort/stop support, collapsible `<think>` / reasoning blocks, GitHub-Flavored Markdown (tables, task lists, strikethrough), and syntax-highlighted code blocks.
* **Live Model Discovery & Per-Chat Models**: Automatically fetches live models from Groq and OpenRouter on load, key changes, and view switches, with provider tabs, search filtering, capability/free badges, and per-session model persistence.
* **Voice Input & Transcription (Groq)**: Record from your microphone or upload audio/video files (up to 25 MB) for transcription with Groq Whisper models, auto language detection or explicit language selection, timestamped segments, `.txt` / `.srt` export, and IndexedDB history.
* **Text-to-Speech (Groq Speech Studio)**: Generate speech with Groq Orpheus (`canopylabs/orpheus-v1-english`, `canopylabs/orpheus-arabic-saudi`), complete with WaveSurfer waveform playback, speed control, and IndexedDB history.
* **Session & Data Portability**: Searchable session sidebar, inline message editing, response regeneration, configurable temperature and context window, per-chat system prompt overrides, `.md` / `.txt` / `.json` chat export, and full workspace JSON backup/import.
* **Light, Dark & System Themes**: Warm-paper light mode and low-glare dark mode with automatic system preference syncing.

## Tech Stack

* **Frontend**: React 19, Vite, Tailwind CSS, Lucide React, Framer Motion
* **AI & Media**: OpenAI-compatible SSE client (`fetch`), `groq-sdk` (audio transcription), `wavesurfer.js`
* **Markdown & Utilities**: `react-markdown`, `remark-gfm`, `react-syntax-highlighter`, `sonner`, `uuid`
* **Testing**: Vitest, Testing Library

## Getting Started

### Prerequisites

* Node.js (LTS recommended)
* A [Groq API Key](https://console.groq.com/) and/or an [OpenRouter API Key](https://openrouter.ai/keys)

### Installation

```bash
npm install
npm run dev
```

### Scripts

* `npm run dev` — Start the Vite development server
* `npm run build` — Build the static production bundle into `dist/`
* `npm run lint` — Run ESLint across the project
* `npm test` — Run unit and component tests with Vitest

## Configuration & Privacy

* Upon first launch, enter your **Groq** and/or **OpenRouter** API key in Settings. Keys are stored only in `localStorage` and sent directly from your browser to the chosen provider.
* Use **Settings → Model & Data** to adjust temperature and context window size, export/import workspace backups (API keys excluded), or clear all local data.
