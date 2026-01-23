# FISE Web

A file sharing web application frontend built with [Astro](https://astro.build/), [Vue](https://vuejs.org/), and [TailwindCSS](https://tailwindcss.com/).

This project is the web interface for the [FISE backend](https://github.com/PixelFederico/fise).

## Use Cases

This application is designed for simple file sharing. Users can upload files and share download links with anyone.

**Key design choice:** Download paths (`/download/[id]`) are not protected by authentication. This allows users to share file links directly without requiring recipients to log in, making file sharing straightforward and frictionless.

Only authenticated users can upload files and manage their uploads through the dashboard.

## Features

- User authentication with invitation-based signup
- Secure file uploads with progress tracking
- Public file downloads with image/video preview (no login required)
- Admin panel for file management
- Docker deployment support

## Prerequisites

- Node.js v18+
- PostgreSQL database
- [FISE backend](https://github.com/PixelFederico/fise) running

## Configuration

Copy `.env.example` to `.env` and configure the following environment variables:

| Variable      | Description              | Example                 |
| ------------- | ------------------------ | ----------------------- |
| `SITE_URL`    | Frontend URL             | `http://localhost:4321` |
| `BACKEND_URL` | FISE backend URL         | `http://127.0.0.1`      |
| `DB_USER`     | PostgreSQL username      | `postgres`              |
| `DB_PASSWORD` | PostgreSQL password      | `postgres`              |
| `DB_HOST`     | PostgreSQL host          | `127.0.0.1`             |
| `DB_PORT`     | PostgreSQL port          | `5432`                  |
| `DB_NAME`     | PostgreSQL database name | `fise`                  |

## Installation & Running

### Option A: Docker Compose (Production)

The `docker-compose.yml` includes three services:

| Service    | Description                     |
| ---------- | ------------------------------- |
| `fise`     | The FISE backend file manager   |
| `fise-web` | This Astro frontend application |
| `fise-db`  | PostgreSQL database             |

1. Create a `.env` file with your configuration (see Configuration section)

2. Create data directories:

   ```bash
   mkdir -p data/files data/db data/private
   ```

3. Start all services:

   ```bash
   docker compose up -d
   ```

4. **Important: Configure the backend public key**

   The FISE backend needs the public key to verify JWT tokens. After starting the services:
   - Visit `http://your-site-url/api/auth/jwks` in your browser
   - Copy the value of the `x` key from the JSON response
   - Save it to the `data/pubkey` file:

   ```bash
   echo "your-x-key-value" > data/pubkey
   ```

   Then restart the backend:

   ```bash
   docker compose restart fise
   ```

5. Generate your first signup link:

   ```bash
   docker compose exec fise-web npm run auth
   ```

### Option B: Manual Setup (Development)

1. Clone the repository:

   ```bash
   git clone https://github.com/PixelFederico/fise-web.git
   cd fise-web
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy and configure environment variables:

   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Important: Generate JWT key**

   This step is required for authentication to work:

   ```bash
   npm run generateKey
   ```

   This creates a `private/key.pem` file containing the Ed25519 private key.

5. Run Prisma migrations:

   ```bash
   npx prisma migrate deploy
   ```

6. Start the development server:

   ```bash
   npm run dev
   ```

7. **Configure the FISE backend with the public key**

   The backend needs the public key to verify JWT tokens:
   - Visit `http://localhost:4321/api/auth/jwks`
   - Copy the value of the `x` key from the JSON response
   - Save it to the backend's `pubkey` file (see [FISE backend](https://github.com/PixelFederico/fise) documentation)

8. Start the [FISE backend](https://github.com/PixelFederico/fise)

9. Generate your first signup link:

   ```bash
   npm run auth
   ```

## Scripts

| Script                | Command                            | Description                                                         |
| --------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`         | `astro dev --host`                 | Start development server (accessible on network)                    |
| `npm run build`       | `astro build`                      | Build for production                                                |
| `npm run preview`     | `astro preview`                    | Preview production build                                            |
| `npm run generateKey` | `tsx scripts/generateKey.ts`       | Generate JWT Ed25519 key pair for authentication                    |
| `npm run auth`        | `tsx scripts/generateLoginLink.ts` | Generate a temporary signup invitation link (expires in 15 minutes) |
| `npm run admin`       | `tsx scripts/updateUser.ts`        | Grant a user the file management dashboard (interactive prompt)     |

## First User Setup

1. Generate a signup invitation link:

   ```bash
   npm run auth
   ```

2. Open the generated link in your browser and register your account

3. Promote the user to admin:

   ```bash
   npm run admin
   ```

   Enter the user's email when prompted and confirm admin status.

## Project Structure

```text
src/
├── pages/          # Astro pages and API routes
├── components/     # Vue components (FileUpload, FileDownload, Admin, etc.)
├── layouts/        # Astro layouts
├── lib/            # Utility functions (auth, prisma, etc.)
└── middleware.ts   # Request middleware for authentication
scripts/            # CLI utility scripts
prisma/             # Database schema and migrations
```

## Roadmap

- [ ] Automatic generation of JWT secret and public key insertion inside FISE backend
- [ ] Automatically create an invitation link for the first user and make it admin
- [ ] User and invitations management on admin page
- [ ] Make a new frontend design (This one is garbage and made with AI)
- [ ] Suggest your features!

## Contributing

Interested in contributing? Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.
