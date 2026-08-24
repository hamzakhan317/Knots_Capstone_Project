# Windows setup

Open CMD or PowerShell in the project folder.

## 1. Install Node.js

Use Node.js 20.16+ or Node.js 22/24.

Check:

```cmd
node -v
npm -v
```

## 2. Install dependencies

```cmd
npm install
```

## 3. Create environment file

```cmd
copy .env.example .env.local
```

Open `.env.local` and add:

- GROQ_API_KEY
- GROQ_MODEL=openai/gpt-oss-120b
- ASTRA_DB_API_ENDPOINT
- ASTRA_DB_APPLICATION_TOKEN
- ASTRA_DB_NAMESPACE
- AUTH_SECRET

Generate AUTH_SECRET:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 4. Validate

```cmd
npm run typecheck
```

## 5. Run

```cmd
npm run dev
```

Open:

http://localhost:3000

## 6. Production test

```cmd
npm run build
npm start
```

Open:

http://localhost:3000

## 7. GitHub

```cmd
git init
git add .
git commit -m "feat: production RAG knowledge assistant"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

Never commit `.env.local`.

## 8. Vercel

Import the GitHub repository into Vercel.

Add the same environment variables under:

Project → Settings → Environment Variables

Deploy.

## 9. First production test

- Register.
- Upload a TXT file first.
- Ask a question whose answer is inside the file.
- Confirm the answer streams.
- Confirm the Sources chips appear.
- Upload a PDF.
- Delete a document.
- Start a second conversation.
- Refresh the page and confirm conversation history remains.
- Open `/api/health` and confirm `ok: true`.
