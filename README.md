# AetherChat

A fast, zero-infrastructure, bring-your-own-key AI client for the **Groq API**, built with **React 19**, **Vite**, **Tailwind CSS**, and **Framer Motion**. Your API key, conversations, transcriptions, and generated speech stay entirely in your browser.

## Features

* **Streaming Chat Interface**: Real-time token streaming with abort/stop support, collapsible `<think>` reasoning blocks, GitHub-Flavored Markdown (tables, task lists, strikethrough), syntax-highlighted code blocks, and starter prompts.
* **Live Model Discovery & Per-Chat Models**: Automatically fetches available models from Groq with capability badges (`Reasoning`, `Agentic`, `Guard`) and remembers each conversation's selected model.
* **Voice Input & Transcription**: Record from your microphone or upload audio/video files (up to 25 MB) for transcription with `whisper-large-v3` / `whisper-large-v3-turbo`, auto language detection or explicit language selection, timestamped segments, `.txt` / `.srt` export, and IndexedDB history.
* **Text-to-Speech (Speech Studio)**: Generate lifelike speech with Groq Orpheus (`canopylabs/orpheus-v1-english`, `canopylabs/orpheus-arabic-saudi`) and legacy PlayAI voices, complete with WaveSurfer waveform playback, speed control, and IndexedDB history.
* **Session & Data Portability**: Searchable session sidebar, inline message editing, response regeneration, configurable temperature and context window, per-chat system prompt overrides, `.md` / `.txt` / `.json` chat export, and full workspace JSON backup/import.
* **Light, Dark & System Themes**: Warm-paper light mode and low-glare dark mode with automatic system preference syncing.

## Tech Stack

* **Frontend**: React 19, Vite, Tailwind CSS, Lucide React, Framer Motion
* **AI & Media**: `groq-sdk`, `wavesurfer.js`
* **Markdown & Utilities**: `react-markdown`, `remark-gfm`, `react-syntax-highlighter`, `sonner`, `uuid`
* **Testing**: Vitest, Testing Library

## Getting Started

### Prerequisites

* Node.js (LTS recommended)
* A [Groq API Key](https://console.groq.com/)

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

* Upon first launch, enter your **Groq API Key** in Settings. Keys are stored in `localStorage` and sent only to Groq.
* Use **Settings → Model & Data** to adjust temperature and context window size, export/import workspace backups (API key excluded), or clear all local data.
