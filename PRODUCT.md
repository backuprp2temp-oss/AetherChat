# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A wider audience beyond the developer: people who want a fast, polished AI chat client over Groq models — chat, voice transcription, and text-to-speech — using a hosted instance or self-hosting the static build themselves. Each user brings their own Groq API key; there is no server-side onboarding.

## Product Purpose

AetherChat is a browser-based interface to the Groq API: multi-session chat with markdown rendering and syntax-highlighted code, voice-to-text transcription (whisper-large-v3), text-to-speech (PlayAI TTS), model switching, a global system prompt, and chat export as text files. It exists so anyone can use Groq's models through a capable client without deploying infrastructure or creating an account. Success is a new user pasting their key and immediately having a chat client they keep using.

## Positioning

Zero-infrastructure, bring-your-own-key Groq client: the entire product is a static page, the key never leaves the browser, and conversations live in localStorage. A neighboring product would have to add a backend, an account system, or a hosted key vault to match — the no-server promise is the mechanism.

## Operating Context

- Runs from any static host (Vite build output) or `npm run dev` locally.
- First launch prompts for the user's Groq API key (stored in localStorage) and an optional global system prompt.
- Three views — Chat, Transcription, TTS — switched in the main layout; switching views auto-selects a matching model family.
- Users are expected to have or obtain a Groq API key from console.groq.com.

## Capabilities and Constraints

Confirmed functionality:
- Multi-session management: create, auto-title from the first message, rename, delete; persisted in localStorage.
- Message tools: edit prior messages (truncates and re-answers), regenerate the last response, copy to clipboard.
- Markdown rendering with syntax-highlighted code blocks and starter prompt cards.
- Voice input via whisper-large-v3 transcription; TTS via playai-tts.
- Chat history export as text files; dark-themed responsive UI.

Binding constraints (user-confirmed):
- Browser-only, no backend: the API key stays in localStorage and calls go directly from the browser to Groq.
- Local-first, no accounts: sessions and transcripts live in localStorage; no accounts or server-side sync.

Current implementation, not binding:
- Groq is the only provider implemented today; whether other providers are in scope is undecided.

## Brand Commitments

- The name is **AetherChat** (user-confirmed binding). Future work should surface it in the UI and page title; today no name appears in the UI and the page title reads "Groq AI Webapp".
- Visual direction (2026-10-29, standing preference after two declined direction hands): the **modern popular AI chat interface** — convention is the commitment, executed at **Perplexity's craft level**, the sole user-chosen reference product. Theme-aware light + dark. No logo, voice, or other visual assets are committed; the favicon is still the default Vite mark (an asset gap, not a commitment).

## Evidence on Hand

- Working implementation: React 19 + Vite + Tailwind CSS 3 + Framer Motion + Groq SDK (src/), with README.md describing features and setup.
- No testimonials, press, case studies, benchmarks, or marketing content exist. Future work must not fabricate any.

## Product Principles

1. Zero infrastructure by construction: the product must keep working as a static page; anything requiring a server breaks its core promise.
2. Privacy is architectural: the user's key and conversations stay in their browser, sent nowhere but Groq.
3. Built for strangers: a wider audience means first-run, empty states, and error handling cannot assume the developer's context.
4. Local data stays portable: sessions belong to the user and remain exportable; convenience must never create lock-in.
