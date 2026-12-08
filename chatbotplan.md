# 🤖 PUB GradPath — AI Advisor Chatbot Implementation Plan (`chatbotplan.md`)

> **Inspiration:** PH HealthCare AI Assistant  
> **Target Project:** PUB GradPath (*Higher-Study Discovery & Application Workspace*)  
> **Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, TanStack React Query v5, Express.js, Prisma ORM, PostgreSQL, Google Gemini (`gemini-1.5-flash`)

---

## 1. Overview & Objectives

Just as **PH HealthCare** provides an intelligent, database-grounded medical assistant that guides patients to the right doctors and answers health queries in real time, **PUB GradPath AI Advisor** will serve as a 24/7 higher-study admissions & mentorship assistant.

### Core Goals
1. **Always Accessible:** Floating bottom-right chat widget available on both public marketing pages and authenticated dashboards.
2. **Database-Grounded (Zero Hallucination):** Queries live PostgreSQL tables (`opportunities`, `mentor_profiles`, `universities`) so recommendations link directly to real records in the app.
3. **User-Aware Personalization:** When a student is logged in, the assistant reads their academic profile (CGPA, IELTS/GRE scores, research interests, shortlisted applications) to give tailored advice.
4. **Bilingual Support:** Understands and responds naturally in both **English** and **Bangla** (including Banglish).
5. **Resilient Fallback:** Uses `GEMINI_API_KEY` (already configured in `src/app/config/index.ts`), with a deterministic database-search fallback if the API key is missing or rate-limited.

---

## 2. Feature List (PH HealthCare Parity)

| # | Feature | Description |
| :-: | :--- | :--- |
| **1** | **Floating Chat Widget** | Bottom-right toggle button with pulse indicator, expandable chat window (`380px × 540px` desktop, responsive mobile sheet), minimize & clear-chat controls. |
| **2** | **Quick Starter Chips** | One-click prompts for fast engagement (e.g., *"Find fully-funded CS Masters"*, *"Check my IELTS eligibility"*, *"Find a mentor for SOP review"*, *"How to email a professor?"*). |
| **3** | **DB-Grounded Recommendations** | Searches PostgreSQL for matching opportunities and approved mentors, returning clickable **Action Cards** inside the chat. |
| **4** | **Personalized Student Context** | Optional JWT auth reads `StudentProfile`, `AcademicRecord`, `TestRecord`, and `Application` data to personalize eligibility & gap answers. |
| **5** | **Multi-Turn Conversation Memory** | Sends recent conversation history (`last 8 messages`) so users can ask natural follow-up questions. |
| **6** | **Rich Markdown & Action Cards** | Renders formatted bullet lists, bold highlights, **Opportunity Cards** (University, Deadline, Funding badge), and **Mentor Cards** (Name, Institution, *"Book Slot"* button). |
| **7** | **Follow-Up Suggestion Pills** | After every AI reply, displays 2–3 contextual follow-up question chips to keep the conversation flowing. |
| **8** | **Bilingual (EN / BN)** | Automatically replies in the language the user writes in (English or Bangla). |

---

## 3. System Flow Architecture

```
User (Browser Widget)
   │  POST /api/v1/ai-chatbot/message
   │  { message, history[], currentPath }
   ▼
Express Router (Optional Auth Middleware)
   │  • If JWT cookie/header exists → attach req.user (STUDENT / MENTOR / ADMIN)
   │  • If guest → continue as guest user
   ▼
Zod Validation (ai-chatbot.validation.ts)
   │  • Validate message (1..1000 chars) & history array
   ▼
AI Chatbot Service (ai-chatbot.service.ts)
   ├── 1. Extract search keywords from user message
   ├── 2. Query PostgreSQL via Prisma:
   │      • Top 5 matching Opportunities (with University & Funding)
   │      • Top 3 matching Approved Mentors (with Expertise & Institution)
   │      • (If logged in as STUDENT) Load CGPA, IELTS/GRE, Interests, Shortlists
   ├── 3. Build Grounded System Prompt + Conversation History
   ├── 4. Call Google Gemini API (gemini-1.5-flash)
   │      • If Gemini fails/no key → Run deterministic DB keyword matcher fallback
   └── 5. Return structured JSON response
   ▼
Frontend ChatbotWidget
   ├── Render formatted AI message
   ├── Render clickable Opportunity & Mentor cards
   └── Render clickable follow-up chips
```

---

## 4. Backend Implementation Plan (`ShimanaPeriye Backend`)

Create a new modular domain folder: `src/app/module/ai-chatbot/`

### Files to Create
1. **`ai-chatbot.interface.ts`**
   * `IChatHistoryItem`: `{ role: "user" | "model"; text: string }`
   * `IChatRequestPayload`: `{ message: string; history?: IChatHistoryItem[]; currentPath?: string }`
   * `IChatResponse`: `{ reply: string; suggestedOpportunities: [...]; suggestedMentors: [...]; followUpQuestions: string[]; source: "gemini" | "fallback" }`
2. **`ai-chatbot.validation.ts`**
   * `sendMessageZodSchema`: Validates `message` (non-empty string, max 1000 chars) and optional `history` (max 12 items).
3. **`ai-chatbot.service.ts`**
   * `buildStudentContext(userId)`: Fetches `StudentProfile`, `AcademicRecord`, `TestRecord`, and active `Application` records.
   * `searchRelevantOpportunities(query)`: Uses Prisma `contains` / `mode: "insensitive"` across `title`, `fieldOfStudy`, `country`, `university.name`, `fundingType`.
   * `searchRelevantMentors(query)`: Queries approved `MentorProfile` records matching expertise/institution/bio.
   * `sendMessage(payload, user?)`: Calls Gemini with strict JSON output instructions; falls back gracefully to a smart summary if Gemini is unavailable.
   * `getStarterSuggestions(user?)`: Returns dynamic quick-prompt chips based on the user's role and missing profile items.
4. **`ai-chatbot.controller.ts`**
   * `sendMessage` & `getSuggestions` wrapped in `catchAsync` + `sendResponse`.
5. **`ai-chatbot.route.ts`**
   * `POST /api/v1/ai-chatbot/message` (uses `optionalAuth` so both guests and logged-in users can chat).
   * `GET /api/v1/ai-chatbot/suggestions` (uses `optionalAuth`).
6. **Middleware & Router Wiring**
   * Add `optionalAuth` helper in `src/app/middleware/checkAuth.ts` (attaches `req.user` if valid token exists, never throws `401` for guests).
   * Register `AiChatbotRoutes` in `src/app/routes/index.ts` under `/ai-chatbot`.

### API Contract (`POST /api/v1/ai-chatbot/message`)

**Request Body:**
```json
{
  "message": "Are there any fully funded CS Masters programs in Canada?",
  "history": [
    { "role": "user", "text": "Hi" },
    { "role": "model", "text": "Hello! I'm your PUB GradPath AI Advisor. How can I help?" }
  ],
  "currentPath": "/opportunities"
}
```

**Response Body (`200 OK`):**
```json
{
  "statusCode": 200,
  "success": true,
  "message": "AI response generated successfully",
  "data": {
    "reply": "Yes! Based on our verified database, we have fully funded Computer Science Master's opportunities in Canada. With your IELTS 7.5, you meet the language cutoff for UBC.",
    "suggestedOpportunities": [
      {
        "id": "uuid-1",
        "title": "M.Sc. in Computer Science",
        "universityName": "University of British Columbia",
        "country": "Canada",
        "fundingType": "FULLY_FUNDED",
        "deadline": "2026-12-15T00:00:00.000Z"
      }
    ],
    "suggestedMentors": [
      {
        "id": "mentor-uuid-1",
        "name": "Dr. Sarah Ahmed",
        "institution": "University of Toronto",
        "designation": "Postdoctoral Researcher"
      }
    ],
    "followUpQuestions": [
      "What are the required documents for UBC?",
      "Book a 1-on-1 SOP review with a mentor"
    ],
    "source": "gemini"
  }
}
```

---

## 5. Frontend Implementation Plan (`ShimanaPeriye-frontend`)

### Files to Create
1. **`src/types/chatbot.type.ts`**
   * TypeScript interfaces for messages, opportunity cards, mentor cards, and API responses.
2. **`src/api/chatbot.api.ts`**
   * `sendChatbotMessage(payload)` $\rightarrow$ `POST /ai-chatbot/message`
   * `getChatbotSuggestions()` $\rightarrow$ `GET /ai-chatbot/suggestions`
3. **`src/hooks/chatbot.hook.ts`**
   * `useSendChatbotMessage()` (`useMutation`)
   * `useChatbotSuggestions()` (`useQuery`)
4. **`src/components/features/ai-chatbot/chatbot-widget.tsx`**
   * Floating bottom-right button (`fixed bottom-5 right-5 z-50`).
   * Clean card container matching PUB GradPath's emerald/primary theme and dark-mode support.
   * **Header:** Sparkle icon, *"GradPath AI Advisor"*, *"Online • Powered by Gemini"*, Clear Chat & Close buttons.
   * **Message List:** Auto-scrolls to latest message; renders user bubbles, AI bubbles, inline clickable **Opportunity Cards** (`/opportunities/[id]`), **Mentor Cards** (`/student/mentors` or `/mentor-schedule`), and typing dots animation.
   * **Quick Chips & Input:** Horizontal scrollable starter chips + textarea/input with Send button.
5. **Global Integration**
   * Mount `<ChatbotWidget />` in `src/app/layout.tsx` (inside the React Query / Auth providers) so it persists smoothly across public and dashboard pages.

---

## 6. Security & Performance Guardrails

1. **Prompt Injection & Data Privacy:** Never send passwords, tokens, or other students' data to Gemini. Only send the *currently authenticated* user's own academic summary.
2. **Strict Grounding:** Instruct Gemini in the system prompt to **only** cite opportunity IDs and mentor IDs provided in the context JSON, and never invent deadlines or URLs.
3. **Input Limits:** Cap user message length at `1000` characters and conversation history at `12` turns to control token usage and latency.
4. **Rate Limiting / Error Resilience:** If Gemini returns `429` or `500`, automatically fall back to returning matching database records with a helpful structured message so the chatbot never crashes.

---

## 7. Implementation Checklist

- [ ] **Step 1 (Backend):** Add `optionalAuth` middleware in `checkAuth.ts`.
- [ ] **Step 2 (Backend):** Create `src/app/module/ai-chatbot/` (`interface`, `validation`, `service`, `controller`, `route`) and mount in `routes/index.ts`.
- [ ] **Step 3 (Backend):** Verify `GEMINI_API_KEY` in `.env` and test `/api/v1/ai-chatbot/message` + fallback behavior.
- [ ] **Step 4 (Frontend):** Create `chatbot.type.ts`, `chatbot.api.ts`, and `chatbot.hook.ts`.
- [ ] **Step 5 (Frontend):** Build `ChatbotWidget.tsx` with Markdown rendering, Opportunity/Mentor action cards, and starter chips.
- [ ] **Step 6 (Frontend):** Mount `<ChatbotWidget />` in `src/app/layout.tsx` and test across Guest, Student, and Mentor views.
