# BriefReady — Project Brief Review

**"Clarify Before You Commit. Build Without Guesswork."**

BriefReady helps freelancers, developers, designers, and agencies convert vague client requests into structured, evidence-backed, editable project briefs.

## Features

- **Evidence-Based Requirement Classification**: Separates client requests into **Confirmed** (backed by exact verbatim quotations), **Unclear**, and **Missing** decisions.
- **Vague Language & Scope Creep Detection**: Flags subjective phrases (`modern`, `fast`, `ASAP`, `all necessary features`) and open-ended contractual risks (`unlimited revisions`, `any additional features`).
- **Contradiction Detection**: Highlights conflicting expectations without guessing which version the client prefers.
- **Editable Project Brief & Side-by-Side Comparison**: Edit any section, add follow-up updates with source attribution, compare against the untouched original request, or restore the original generated brief.
- **Deliverables Checklist**: Keeps confirmed build deliverables strictly separated from Pending Scope Decisions.
- **Prioritized Clarification Questions**: Organizes High, Medium, and Low priority questions and builds a ready-to-send client message.
- **Export & History**: Copy targeted sections or export to PDF, Markdown, and TXT, with automatic LocalStorage brief history.
- **AI + Demo Mode**: Uses server-side Gemini analysis when `GEMINI_API_KEY` is configured and automatically falls back to a deterministic rule-based NLP engine in demo mode.

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (optional for AI mode; demo mode works without keys):
   Copy `.env.example` to `.env` and set `GEMINI_API_KEY` if using AI analysis.

3. Run the development server (port 3000):
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   npm start
   ```
