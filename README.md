# Gemini Reflection Journal

> A secure, user-authenticated AI reflection journal that turns private journal history into grounded, source-linked memory recall using Gemini, Firebase Authentication, Cloud Firestore, and Google Cloud Run.

## Live Application

**Cloud Run:** `https://gemini-reflection-journal-795623682299.asia-south1.run.app`

**Source Repository:** `https://github.com/codewithashif/gemini-reflection-journal`

---

## 📸 Product Preview

### Authenticated Reflection Workspace

A production-deployed reflection workspace with Firebase Authentication, owner-isolated Cloud Firestore persistence, multiple Gemini reflection modes, Ask Your Journal, and AI Digest.

<p align="center">
  <img src="docs/screenshots/dashboard-desktop.png" alt="Gemini Reflection Journal authenticated desktop workspace" width="100%">
</p>

### ✨ Standout Experience — Ask Your Journal

Ask natural-language questions across private saved reflections. The backend verifies the Firebase identity, retrieves only the authenticated user's records, ranks bounded candidates, and returns a grounded Gemini answer with source citations.

<p align="center">
  <img src="docs/screenshots/ask-journal-grounded.png" alt="Ask Your Journal grounded memory answer with source citations" width="900">
</p>

### Guided Memory Recall

Three starter questions help users discover the feature without automatically triggering a Gemini request.

<p align="center">
  <img src="docs/screenshots/ask-journal-starter.png" alt="Ask Your Journal starter questions" width="900">
</p>

### 📱 Responsive Experience

The reflection workflow adapts to narrow and mobile layouts while keeping the core modes, journal editor, and actions usable.

<p align="center">
  <img src="docs/screenshots/mobile-responsive.png" alt="Gemini Reflection Journal mobile responsive interface" width="360">
</p>

---

## Why I Built This

Most AI journaling tools help users respond to what they are writing right now.

I wanted to explore a different problem:

**Can an AI journal help a user meaningfully recall patterns, decisions, challenges, and progress from their own private reflection history — without trusting the browser to decide which user's data should be searched?**

Gemini Reflection Journal started from the Personal Gemini Journal challenge baseline and was extended into a secure reflection workspace with authenticated persistence, multi-turn AI interactions, an executive reflection digest, and a custom feature called **Ask Your Journal**.

---

# ✨ Standout Feature — Ask Your Journal

**Ask Your Journal** is a private AI memory-recall experience built on top of the user's own saved reflections.

Examples:

- “What have I learned recently?”
- “What challenges keep coming up?”
- “What progress have I made on my goals?”

Instead of sending client-selected journal entries directly to Gemini, the application follows an identity-bound backend retrieval flow:

1. The signed-in client obtains a Firebase ID token.
2. The backend verifies that token using Firebase Admin.
3. The backend derives the authenticated `verifiedUid`.
4. The client-supplied UID and candidate journal records are not trusted.
5. The backend loads records from:

   `/users/{verifiedUid}/interactions`

6. Stored entries are bounded and ranked using lightweight token relevance scoring.
7. A maximum of five candidate reflections are supplied to Gemini.
8. Journal excerpts are wrapped in explicit anti-prompt-injection boundaries.
9. Gemini synthesizes a grounded answer.
10. The response returns source IDs that are mapped back to verified journal records.
11. Users can click a source citation to open the actual saved reflection.

This is intentionally described as **grounded private journal recall**, not vector semantic search.

---

## Core Capabilities

| Capability | What it does |
|---|---|
| **Google Sign-In** | Authenticates users using Firebase Authentication. |
| **Private Firestore Vault** | Stores reflections under owner-scoped Firestore paths. |
| **Deep Reflection** | Uses Gemini for thoughtful reframing and reflective questions. |
| **Creative Brainstorm** | Generates alternative perspectives and ideas. |
| **Structured Summary** | Converts a reflection into themes and key signals. |
| **Action Plan** | Turns reflections into concrete next steps. |
| **Multi-Turn Follow-Up** | Lets users continue a Gemini conversation around an existing reflection. |
| **History + Search** | Filters saved reflections by title, user-written content, tags, and category. |
| **AI Digest** | Synthesizes patterns across recent journal entries. |
| **Ask Your Journal** | Recalls information from private journal history with source citations. |
| **Responsive UI** | Tested across desktop and narrow/mobile layouts. |
| **Copy Feedback** | Provides visible confirmation when AI output is copied. |

---

## 🏆 How This Project Addresses the Evaluation Criteria

The challenge evaluates submissions on **Authenticity, Usability, Stability, and Security**. Gemini Reflection Journal was designed around each of these areas rather than treating them as afterthoughts.

| Evaluation Area | Evidence in This Project |
| --- | --- |
| **Authenticity** | Extends the starter journal into a distinct reflection workspace with multiple reflection modes, AI Digest, history/search, multi-turn follow-up, and the custom **Ask Your Journal** grounded memory-recall experience. |
| **Usability** | Google Sign-In, clear reflection modes, guided starter questions, searchable history, clickable source citations, visible copy feedback, empty-state guidance, and responsive desktop/mobile layouts. |
| **Stability** | Server-side error handling, bounded request payloads, a `/api/health` endpoint, model fallback handling for transient Gemini failures, safe API response parsing, and tested core user flows. |
| **Security** | Firebase ID tokens are verified server-side, client-supplied user IDs are not trusted, Firestore records are scoped to the verified user, owner-bound Firestore rules prevent cross-user access, Gemini calls stay behind the backend, and journal excerpts are treated as untrusted context before grounded synthesis. |

### Evaluation-Focused Design Decisions

- **Beyond the starter baseline:** Ask Your Journal recalls information from the signed-in user's own saved reflections and returns source-linked results.
- **Identity-bound retrieval:** the backend derives the journal path from the verified Firebase identity instead of trusting browser-supplied ownership information.
- **Grounded memory recall:** only bounded, relevant journal excerpts are supplied to Gemini for synthesis.
- **No automatic Gemini calls from starter prompts:** suggested questions only populate the input, helping reduce accidental requests and unnecessary quota usage.
- **Production validation:** authentication, persistence, user isolation, reflection generation, history, grounded recall, responsive behavior, and Cloud Run deployment were manually tested.

---

# Architecture

```mermaid
flowchart TD
    A[User] --> B[React + TypeScript Client]
    B --> C[Firebase Authentication]
    C -->|Firebase ID Token| D[Express Backend]

    B -->|Owner-scoped read/write| E[Cloud Firestore]

    D -->|verifyIdToken| F[Firebase Admin]
    F -->|verifiedUid| D

    D --> G[Gemini API]

    D -->|Ask Your Journal| H[Authoritative Firestore Retrieval]
    H --> I["/users/{verifiedUid}/interactions"]  
    I --> J[Bounded Relevance Ranking]
    J --> K[Top Candidate Excerpts]
    K --> G

    G --> L[Grounded Answer + Source IDs]
    L --> B

    M[Google Cloud Run] --> D
```

---

## Security Hardening & Zero-Trust Architecture

1. **Server-Side Authentication**: All Gemini API endpoints (`/api/gemini/reflect`, `/api/gemini/chat`, `/api/gemini/summarize`, `/api/gemini/ask-journal`) require a valid Firebase ID token verified via the Firebase Admin SDK.
2. **Authoritative Data Scoping**: Client-provided UIDs are ignored. The backend strictly uses the cryptographically verified `decodedToken.uid` to query Firestore.
3. **Prompt Injection Mitigation**: Journal entries injected into system context are enclosed within strict boundary tags (`--- BEGIN JOURNAL ENTRY ---`), treating user data strictly as untrusted text.
4. **DoS Defense**: Express body parsing is locked to a strict `100kb` payload limit (`HTTP 413` on oversize payloads).
5. **Model Resilience**: Server-side fallback ladder automatically handles transient API disruptions:
   - Primary: `gemini-3.6-flash`
   - High-Availability Fallback: `gemini-3.1-flash-lite`
   - Dynamic Alias: `gemini-flash-latest`
   - Deep Reasoning Fallback: `gemini-3.7-flash`

---

## Firestore Security Rules

Deploy the following security rules to enforce owner-bound data isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Google Cloud Run Deployment Guide

### 1. Environment & Prerequisites

Ensure the Google Cloud SDK is authenticated and configured:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud config set run/region asia-south1
```

Enable required Google Cloud APIs:

```bash
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

### 2. Secret Management Setup

Store your Gemini API key in **Google Cloud Secret Manager**:

```bash
# Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Retrieve your project number
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format='value(projectNumber)')

# Grant the default Cloud Run service account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Cloud Run Deployment

Deploy the container to Cloud Run in `asia-south1`:

```bash
gcloud run deploy gemini-reflection-journal \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest
```

### 4. Mandatory Campaign Labeling

Apply the mandatory verification resource label:

```bash
gcloud run services update gemini-reflection-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=asia-south1
```

---

## Functional Walkthrough & Test Cases

| Test Case | Scenario / Interaction | Expected Outcome |
| :--- | :--- | :--- |
| **TC-01: Google Authentication** | Click **"Continue with Google"** on landing page. | Federated Google OAuth popup launches; on confirmation, navigates to the authenticated dashboard displaying avatar, name, and email. |
| **TC-02: Mode Selection** | Click through **Deep Reflection**, **Creative Brainstorm**, **Structured Summary**, and **Action Plan**. | Active pill highlights with corresponding theme color; dynamic placeholder text updates to match the selected mode. |
| **TC-03: Reflection Submission & Fallback** | Enter thoughts in text area and click **"Generate Insight & Save"**. | Server-side Express proxy calls Gemini with fallback ladder; returns analysis, suggested title, and tags. Entry is automatically sanitized of `undefined` fields and saved to `/users/{userId}/interactions`. |
| **TC-04: Multi-Turn Conversation** | In the Reflection Detail modal, type a follow-up inquiry into the chat input and click **"Send"**. | Gemini responds in context of the original reflection; multi-turn messages update in real-time in Firestore under `conversationHistory`. |
| **TC-05: Vault History & Search** | Navigate to the **"History"** tab, type a search keyword, or toggle category filter buttons. | Entries filter dynamically by title, body, tags, and category. |
| **TC-06: AI Executive Digest** | Click **"AI Digest"** / **"Synthesize Reflections"**. | Summarizes recent journal entries into recurring themes, emotional patterns, and upcoming focus points. |
| **TC-07: Ask Your Journal (Recall)** | Open **"Ask Your Journal"**, ask a question (e.g., *"What challenges keep coming up?"*). | Backend validates ID token, fetches owner's Firestore entries with verified UID, synthesizes a grounded answer with clickable source citations. |
| **TC-08: Deletion & Isolation** | Delete an entry from History or the Detail modal. | Document is deleted from Cloud Firestore; real-time listener updates the list immediately. Other authenticated user accounts cannot view or modify the data. |
| **TC-09: Unauthenticated API Rejection** | Send unauthenticated `POST /api/gemini/reflect` request. | Returns `HTTP 401 Unauthorized`. |
| **TC-10: Payload Size Guard** | Send request $>100\text{KB}$ to `/api/gemini/*`. | Returns `HTTP 413 Payload Too Large`. |
| **TC-11: Health Probe** | `GET /api/health` | Returns minimal `{"status":"ok"}` (`HTTP 200`). |
