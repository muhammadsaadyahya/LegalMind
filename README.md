# LegalMind

A web app where clients and lawyers work on legal cases together. A client opens a case and uploads documents; the lawyer gets AI summaries, asks questions about a document and chats with the client in real time.

Built with React, Express, MongoDB, Socket.IO, Gemini and Pinecone.

## 🎥 Project Demo

A 2-minute narrated walkthrough: a client opens a case and uploads a lease, then the lawyer summarizes it with AI, asks it questions with RAG search, chats with the client in real time, and tries the AI assistant and case predictor. It ends with the admin view.

https://github.com/user-attachments/assets/96fac17b-6798-4790-ab84-e5355b8563f1

## Screenshots

All people and documents shown are made up.

| Lawyer dashboard | Ask a document (RAG) |
|---|---|
| ![Lawyer dashboard with active cases and recent activity](docs/screenshots/dashboard.png) | ![Answer about a deposit deadline with the passages it came from](docs/screenshots/rag-search.png) |
| **AI document summary** | **Live chat: lawyer and client** |
| ![AI summary of a lease agreement](docs/screenshots/document-summary.png) | ![The same chat open for the lawyer and the client](docs/screenshots/chat.png) |
| **Case predictor** | |
| ![Winning probability for an uploaded case brief](docs/screenshots/case-predictor.png) | |

## Features

- **Three roles:** clients open cases, admins assign lawyers and manage users, lawyers work on the cases assigned to them.
- **Cases:** status, priority, milestones, deadlines and an activity log.
- **Documents:** upload to a case, download, delete, and get an AI summary.
- **Ask a document:** pick one document and ask a question in plain English. The answer comes with the passages it was based on.
- **Live chat:** one chat per case, with typing indicators.
- **AI assistant:** a chat for general legal questions and drafting.
- **Case predictor:** upload a case PDF and Gemini estimates the chance of winning. It is one model's guess, not a prediction from past case data.

## Architecture

```mermaid
flowchart TB
    UI["React app<br/>Redux Toolkit"]
    API["Express REST API<br/>JWT + roles"]
    WS["Socket.IO<br/>case chat"]
    ACCESS["Case access check"]
    DB[("MongoDB")]
    FILES[("Uploaded files<br/>on disk")]
    ING["Read text, split into chunks"]
    GEM["Gemini<br/>embeddings + answers"]
    PC[("Pinecone<br/>vectors")]

    UI -->|HTTP| API
    UI <-->|WebSocket| WS
    API --> ACCESS
    WS --> ACCESS
    ACCESS --> DB
    API -->|upload| FILES
    FILES --> ING
    ING -->|chunks| GEM
    GEM -->|vectors| PC
    API -->|question or summary| GEM
    API -->|top 5 chunks of one document| PC
```

## Database

```mermaid
erDiagram
    USER ||--o{ CASE : client
    USER |o--o{ CASE : lawyer
    CASE ||--o{ DOCUMENT : has
    USER ||--o{ DOCUMENT : uploads
    CASE ||--|| CHAT : has

    USER {
        string fullName
        string email
        string role
    }
    CASE {
        ObjectId clientId
        ObjectId lawyerId
        string status
        array milestones
        array deadlines
        array activityLog
    }
    DOCUMENT {
        ObjectId caseId
        ObjectId uploadedBy
        string filePath
    }
    CHAT {
        ObjectId caseId
        array participants
        array messages
    }
```

Milestones, deadlines, activity and chat messages are stored inside their case or chat, because they are always read together with it. A user also has notifications, cash-flow entries and an AI assistant chat, each in its own collection.

## Key design decisions

- **One access check for everything.** Case pages, documents, AI questions and the chat all use [caseAccess.js](Backend/src/utils/caseAccess.js): only the case's client, its lawyer or an admin gets in. Others get "not found", so they can't learn that a case exists.
- **A question searches one document only.** The Pinecone query is filtered by document id, so text from another client's file can't end up in the answer. Gemini is told to answer only from the passages found, and the page shows those passages so the lawyer can check them.
- **Chat identity comes from the token.** The socket connection is checked with the same JWT as the API, and the sender is taken from the token, not from the message. A user can't send a message as someone else.
- **Files are indexed in the background.** Creating embeddings takes time, so the upload finishes first and the document becomes searchable shortly after.

## Tech stack

| Part | Used |
|---|---|
| Frontend | React 18, Vite, Redux Toolkit, React Router, Bootstrap, Framer Motion |
| Backend | Node.js, Express 5, Mongoose, Socket.IO, Multer, pdfreader |
| Login | JWT, bcryptjs |
| AI | Gemini (`gemini-2.5-flash`, `gemini-embedding-001`), Pinecone |

## How to run

You need Node.js 20.19 or newer, MongoDB, a Gemini API key, and a Pinecone API key with an index named `legalmind` (3072 dimensions, the default size of `gemini-embedding-001`).

**1. Backend.** Create `Backend/.env`:

```bash
MONGO_URI=mongodb://localhost:27017/LegalMind
PORT=5000
JWT_SECRET=any-long-random-text
GEMINI_API_KEY=your-key
PINECONE_API_KEY=your-key
```

```bash
cd Backend
npm install
npm run dev
```

**2. Frontend**, in a second terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173. Sign-up creates clients and lawyers only. To make the first admin, set a user's `role` to `admin` in MongoDB.

## Main API routes

All routes start with `/api`.

| Area | Routes |
|---|---|
| Login | `POST /auth/register`, `POST /auth/login` |
| Cases | `GET /cases`, `POST /cases`, `GET /cases/:id`, `PUT /cases/:id` |
| Documents | `POST /documents/upload/:caseId`, `GET /documents`, `GET /documents/download/:id` |
| AI | `POST /ai/rag/:documentId`, `POST /ai/summarize/:documentId`, `POST /ai/ask`, `POST /ai/predict` |
| Chat history | `GET /chats/messages/:caseId` |

## Limits

- There are no automated tests yet.
- AI features read PDFs that contain real text. Scanned PDFs, images and Word files can be uploaded, but not searched or summarized.
- The notification bell shows sample data. The notification and cash-flow APIs exist in the backend but are not connected to a screen yet.
- AI output can be wrong. This is a student project, not legal advice.
