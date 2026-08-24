# Knots AI — Production RAG Knowledge Assistant

Knots AI is a full-stack Retrieval-Augmented Generation application built with Next.js, Groq, LangChain text splitting, and Astra DB Vectorize.

## Features

- Secure email/password authentication with httpOnly JWT cookies
- PDF and TXT upload
- PDF text extraction with `unpdf`
- RecursiveCharacterTextSplitter chunking
- Astra DB Vectorize with NVIDIA `nvidia/nv-embedqa-e5-v5`
- Per-user semantic retrieval so users cannot search each other's documents
- Groq streaming responses
- Markdown + GitHub Flavored Markdown rendering
- Conversation persistence
- Conversation sidebar
- Source citations from retrieved document chunks
- Document management and deletion
- Animated dark UI
- Responsive mobile layout
- Health endpoint
- Input validation with Zod
- Server-only secrets
- Vercel-ready App Router Route Handlers

## Architecture

Browser → Next.js App Router → Auth/API → Astra DB Vector Search → Groq

Astra DB generates embeddings automatically through its Vectorize integration, so you do not need a separate embedding API key.

## Required services

1. Groq API key
2. Astra DB Serverless vector database with a vectorize-enabled collection

## Local setup

```bash
npm install
copy .env.example .env.local
npm run typecheck
npm run dev
```

Open http://localhost:3000.

## Astra DB setup

Create a Serverless vector database and obtain:

- API endpoint
- Application token
- namespace/keyspace

The first upload request automatically creates the required collections if they do not exist.

The chunks collection uses:

- vector dimension: 1024
- metric: cosine
- provider: NVIDIA
- model: `nvidia/nv-embedqa-e5-v5`

If you already have a collection with the same name but a different vector configuration, delete it or change `ASTRA_DB_CHUNKS_COLLECTION` to a new name.

## Vercel deployment

Push the repository to GitHub and import it into Vercel.

Add all variables from `.env.example` to Vercel Project → Settings → Environment Variables.

Then deploy.

For the first production test:

1. Register an account.
2. Upload a small text or PDF file.
3. Wait for the success message.
4. Ask a question whose answer is in the document.
5. Confirm the Sources panel shows the uploaded file.
6. Create a second conversation and verify history persists.

## Important upload limit

The API intentionally limits uploads to 4 MB. This is conservative for serverless deployments and avoids large request-body failures. For larger enterprise files, move the upload bytes to object storage such as Vercel Blob/S3 and process asynchronously.

## Production notes

This implementation is portfolio-grade and intentionally keeps the infrastructure small. For a high-traffic production system, add a distributed rate limiter, object storage, background ingestion jobs, observability/tracing, email verification, password reset, and a managed session/auth provider.

## Commands

```bash
npm run dev
npm run typecheck
npm run build
npm start
```
