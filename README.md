# Tourist Heart

## 1. Tourist Heart

Tourist Heart helps travellers discover family-run stays and local meals. Hosts can manage their listings and receive booking requests. An AI Trip Planner helps travellers shortlist hosts, while a Photo-to-Listing Assistant helps hosts write listing text from photos.

**Live app:** [https://tourist-heart.onrender.com](https://tourist-heart.onrender.com)
**GitHub:** [ShubhamKr100/Tourist-Heart](https://github.com/ShubhamKr100/Tourist-Heart)

The app has a React frontend and an Express API (a set of web endpoints that the browser calls). It stores users, listings, bookings, and reviews in MongoDB.

## 2. Problem and Solution

| Problem | Solution | Example |
| --- | --- | --- |
| Travellers need to compare location, price, meals, and availability. | Search shows real host cards. The planner checks dates and gives an estimated quote. | Search for a stay in Ranchi with a meal, then check dates for a shortlisted host. |
| Local hosts need a simple way to describe their offering and handle bookings. | Hosts edit their listing, review requests, and confirm or cancel them. | A host updates a meal description in My Kitchen and confirms a pending request. |

## 3. Key Features

**For travellers**

- [Home](./hidden-gems-app/src/pages/HomePage.jsx) shows featured listings from MongoDB. [Find Meals](./hidden-gems-app/src/pages/FindMealsPage.jsx) accepts a plain-English search and shows matching listings with linked evidence when available.
- [Host details](./hidden-gems-app/src/pages/HostDetailsPage.jsx) shows photos, prices, a date picker, and reviews. Travellers can send a booking request; the host must confirm it.
- [My Bookings](./hidden-gems-app/src/pages/MyBookingsPage.jsx) shows booking status and review actions. A confirmed, unpaid booking can open Stripe Checkout when Stripe is configured. The backend verifies the Stripe session before marking the booking paid.

**For hosts**

- [My Kitchen](./hidden-gems-app/src/pages/MyKitchenPage.jsx) shows the host's listing. [Edit Listing](./hidden-gems-app/src/pages/HostEditPage.jsx) changes its text, photos, offerings, and prices. [Host Bookings](./hidden-gems-app/src/pages/HostBookingsPage.jsx) lets hosts confirm or cancel pending requests.
- The Photo-to-Listing Assistant suggests editable text from up to three photos and optional notes. It does not save anything until the host applies the draft and clicks **Save Listing**.

**AI workflows**

- Search uses Gemini to extract preferences when available. It retrieves source records, applies database filters, and shows evidence in “Why this matches.”
- The [Trip Planner](./hidden-gems-app/src/pages/TripPlannerPage.jsx) makes a shortlist, checks availability, and requests an itemized estimate from current backend prices. AI search can fall back to regular filtering.

## 4. MERN Stack Explained

MERN names the four main technologies in this app:

| Part | What it does here | Example in this repo |
| --- | --- | --- |
| **MongoDB** | Stores records for people, listings, bookings, and reviews. | [HostProfile](./backend/models/HostProfile.js) stores a host's city, descriptions, photos, and prices. |
| **Express** | Defines API routes and checks requests. | [backend/index.js](./backend/index.js) handles `/api/host/featured` and booking routes. |
| **React** | Builds the pages travellers and hosts use. | [FindMealsPage.jsx](./hidden-gems-app/src/pages/FindMealsPage.jsx) renders search results. |
| **Node.js** | Runs the Express backend. | `npm start` runs [backend/index.js](./backend/index.js). |

[Mongoose](./backend/models/) defines the shape of MongoDB records and connects model code to the database. [Vite](./hidden-gems-app/package.json) runs and builds the React app. Gemini extracts search preferences, summarizes reviews, and drafts listing text. MongoDB **stores** records; MongoDB Atlas Search helps **find** related searchable text. [Stripe](./backend/index.js) hosts the card checkout page for confirmed bookings; payment keys stay on the backend.

## 5. Architecture and Data Flow

```mermaid
flowchart LR
    Browser[React frontend] --> Vite[Vite]
    Vite --> API[Express API on Node.js]
    API --> DB[(MongoDB Atlas)]
    API --> Search[Atlas Vector Search]
    Search --> Docs[SearchDocument embeddings]
    Docs --> DB
    API --> Gemini[Gemini]
    API --> Stripe[Stripe Checkout]
```

For **“Find a stay in Ranchi with a meal”**:

1. The browser sends the text to `POST /api/ai/recommend` through the shared [API client](./hidden-gems-app/src/api.js).
2. The backend asks Gemini to extract preferences when a key is available. It can use its local parser if Gemini is unavailable.
3. The [search service](./backend/services/searchService.js) filters public `HostProfile` records. It ranks them using listing words, price and ratings, plus Atlas vector matches when configured.
4. The backend returns matching hosts and any matched source text. React shows host cards and source links. Booking and payment are separate actions; a search does not book a stay.

The main models are [User](./backend/models/User.js), [HostProfile](./backend/models/HostProfile.js), [Booking](./backend/models/Booking.js), [Review](./backend/models/Review.js), and [SearchDocument](./backend/models/SearchDocument.js). A `HostProfile` belongs to a `User`. A `Booking` links a traveller `User` to a `HostProfile`; a `Review` links a user to a host. `SearchDocument` points back to a host and its source record. Login uses a JWT (JSON Web Token), which the browser sends to protected API routes.

## 6. How AI and RAG Work

### RAG-powered search

RAG means **Retrieval-Augmented Generation**: an AI workflow can use retrieved records as context instead of relying only on a model's memory. In this app, Gemini extracts search preferences; the backend builds the displayed evidence directly from retrieved records. Gemini does **not** write the “Why this matches” citations.

An **embedding** is a list of numbers that represents the meaning of text. Keyword matching finds shared words; semantic matching can find related meaning even when the words differ. [SearchDocument](./backend/models/SearchDocument.js) stores listing, menu, and review text, a source ID, filter data, and an embedding when Gemini is configured. The schema also allows `house_rules`, but the current sync code does not create house-rule documents.

The [search service](./backend/services/searchService.js) can query an Atlas vector index for semantic matches. It also scores words in MongoDB records in application code. An Atlas text index is defined, but the active search function does not query it. City, guest count, budget, meal requirement, and public status affect filtering. Matching source text is returned as evidence; review sources are labelled guest feedback. When Gemini or Atlas vector search is unavailable, regular MongoDB filtering and word scoring still work. The search page shows a fallback message when the API marks the result as a fallback.

### AI Trip Planner

Sign in, describe the trip, and choose a host from the shortlist. Then edit dates, guest count, stay, and meal choices. **Recheck plan** calls the backend for availability and an itemized estimate. **Review booking** opens the host page with those choices prefilled; it does not submit a booking. Gemini is used to extract preferences. Availability and quote calculations use current backend records through separate API calls. The active code does **not** use Gemini tool calling.

### Photo-to-Listing Assistant

A host opens **My Kitchen → Edit Listing → Draft with AI**, chooses up to three saved or uploaded photos, adds optional notes, and selects stay, meal, or both. **Make draft** sends photo bytes to a host-only endpoint and asks Gemini for suggested text. Saved photos must permit browser cross-origin reading; otherwise the host can upload the files. The backend does not fetch arbitrary photo URLs.

The host can edit the draft and uncheck fields they want to keep. **Apply draft to form** only changes selected browser form fields. Suggested tags are shown but are not saved because `HostProfile` has no tags field. The host must confirm price, capacity, amenities, accessibility, and dietary or allergen details. **Save Listing** uses the normal host update route to write MongoDB data; that route calls the existing search-document sync.

### Booking and Stripe verification

1. A signed-in traveller submits a booking request. The backend validates the host, dates, guest limit, selected services, and server-calculated total, then saves it as `Pending`.
2. The host confirms or cancels the request in **Host Bookings**.
3. Only a confirmed, unpaid booking can open Stripe Checkout. Before creating the Checkout session, the backend rechecks current host prices and date conflicts.
4. After Checkout, the frontend sends the session ID to the backend. The backend retrieves the session from Stripe and checks that it is complete and paid, uses INR, has the expected amount, and belongs to the booking and signed-in user. Only then does it set `isPaid`.

Stripe is optional for local development. Without `STRIPE_SECRET_KEY`, Checkout is unavailable. A local build or mocked test is not proof of a real payment.

## 7. Local Setup

Use two Windows PowerShell terminals. Install dependencies in both folders. Create local `.env` files from the examples, then fill in your own values. Do not commit keys or passwords.

**Terminal 1 — backend (default port 5000):**

```powershell
cd 'C:\project cv\Hidden_Gems-main (3)\Hidden_Gems-main\backend'
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Edit .env with your MongoDB URI and JWT secret.
npm run dev
```

**Terminal 2 — frontend (Vite default port 5173):**

```powershell
cd 'C:\project cv\Hidden_Gems-main (3)\Hidden_Gems-main\hidden-gems-app'
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. The frontend example sets `VITE_API_URL=http://localhost:5000/api`; keep the `/api` suffix once, not twice.

| Variable | Where | Use |
| --- | --- | --- |
| `MONGO_URI` | Backend, required | MongoDB connection string. Use your own database. |
| `JWT_SECRET` | Backend, required for login; add it to `.env` | Secret used to sign and verify login tokens. It is used by the code but is missing from the current `.env.example`. |
| `PORT` | Backend, optional | API port; defaults to `5000`. |
| `CLIENT_URL` | Backend, optional | Frontend origin for Stripe return URLs; defaults to `http://localhost:5173`. |
| `GEMINI_API_KEY` | Backend, optional | Enables Gemini requests and embeddings. Keep it private. |
| `GEMINI_GENERATION_MODEL`, `GEMINI_IMAGE_MODEL`, `GEMINI_EMBEDDING_MODEL` | Backend, optional | Select text, image-draft, and embedding models. Use models available to your key. |
| `ATLAS_VECTOR_INDEX` | Backend, optional | Name of the Atlas vector index used by active semantic search. |
| `ATLAS_TEXT_INDEX` | Backend, optional | Name listed in the example config; the current search code does not query this index. |
| `STRIPE_SECRET_KEY` | Backend, optional | Test secret key for Stripe Checkout. Do not put it in frontend config. |
| `SMTP_EMAIL`, `SMTP_PASSWORD` | Backend, optional; add them to `.env` | Gmail account and app password for password-reset email. These are used by the code but absent from `.env.example`. |
| `FROM_NAME` | Backend, optional | Sender name for email; defaults to Tourist Heart. |
| `VITE_API_URL` | Frontend | Shared API base URL, such as `http://localhost:5000/api`. |

To configure Atlas Search, create the `searchDocuments_vector` and `searchDocuments_text` indexes on the **`searchdocuments` collection** (Mongoose's actual collection name) using [atlas-search-indexes.json](./backend/atlas-search-indexes.json) in the Atlas UI. The vector definition uses 3,072 dimensions. Then run the existing backfill command to create or update searchable documents from current hosts and reviews:

```powershell
cd 'C:\project cv\Hidden_Gems-main (3)\Hidden_Gems-main\backend'
npm run backfill:search
npm run evaluate:search
```

The [evaluation script](./backend/scripts/evaluate-search.js) uses an existing public listing's city when one is present, plus a no-match query. It reports top-three IDs, filter violations, citation checks, search mode, and latency. These commands need a working MongoDB connection; embeddings need Gemini.

## 8. Try the Demo

**Traveller:** Search for “Find a stay in Ranchi with a meal.” Open a result and any linked source. Sign in for the Trip Planner, choose a host, enter dates and guest count, and click **Recheck plan**. Review the itemized estimate, then click **Review booking**. Expected result: the host page opens with your choices prefilled. No booking is sent until you submit a request on that page. A confirmed, unpaid booking can later open Stripe Checkout if configured.

**Host:** Sign in as a host. Open **My Kitchen → Edit Listing → Draft with AI**. Choose up to three photos, add notes such as “Family-run stay in Ranchi. We serve home-cooked litti chokha,” and click **Make draft**. Edit the result, choose which fields to apply, then click **Apply draft to form** and **Save Listing**. Expected result: only the selected text changes in the form; the save updates the listing and its searchable text. Drafting alone does not save anything.

A fresh database has no demo listings. Create a host account and a public listing with a city, description, and at least one meal or stay offering. Add reviews if you want to try review evidence or summaries. Use your own photos; this repo does not provide demo photo uploads.

## 9. Project Structure and Verification

```text
./
├── README.md
├── backend/
│   ├── index.js                 Express routes
│   ├── models/                  MongoDB record shapes
│   ├── services/                Gemini, search, photo drafts
│   ├── scripts/                 Search backfill and evaluation
│   ├── test/                    Photo-draft validation tests
│   ├── atlas-search-indexes.json
│   └── .env.example
└── hidden-gems-app/
    ├── src/pages/               React screens
    ├── src/components/          Shared UI and photo assistant
    ├── src/api.js                Shared API client
    ├── package.json
    └── .env.example
```

Run the available checks:

```powershell
cd 'C:\project cv\Hidden_Gems-main (3)\Hidden_Gems-main\hidden-gems-app'
npm run lint
npm run build

cd 'C:\project cv\Hidden_Gems-main (3)\Hidden_Gems-main\backend'
node --check index.js
node --test test/photoDraftService.test.js
```

Lint, build, syntax, and photo-draft validation tests do not need live services. Search evaluation and backfill need MongoDB; Atlas semantic search needs its index and Gemini embeddings. The photo-draft browser preview and apply behavior was checked with a mocked Gemini reply. A live host save, live Gemini photo draft, and real Stripe test checkout still require valid credentials and a signed-in account; do not treat mock checks as proof of payment.
