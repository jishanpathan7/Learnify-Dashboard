# LMS Platform: Next.js 16

This is a repository for Build an LMS Platform: Next.js 16, React, Stripe, Mux, Prisma, Tailwind, PostgreSQL
Key Features:

- Browse & Filter Courses
- Purchase Courses using Stripe
- Mark Chapters as Completed or Uncompleted
- Progress Calculation of each Course
- Student Dashboard
- Teacher mode
- Create new Courses
- Create new Chapters
- Easily reorder chapter position with drag n’ drop
- Upload thumbnails, attachments and videos using UploadThing
- Video processing using Mux
- HLS Video player using Mux
- Rich text editor for chapter description
- Authentication using Clerk
- ORM using Prisma
- PostgreSQL database

### Prerequisites

**Node version 22.x.x**, pnpm (`corepack enable`) and PostgreSQL

### Cloning the repository

```shell
git clone https://github.com/jishanpathan7/Learnify-Dashboard.git
```

### Install packages

```shell
pnpm install
```

### Setup .env.local file


```js
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=
NEXT_PUBLIC_CLERK_SIGN_UP_URL=
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=

DATABASE_URL=

UPLOADTHING_TOKEN=

MUX_TOKEN_ID=
MUX_TOKEN_SECRET=

STRIPE_API_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
STRIPE_WEBHOOK_SECRET=

NEXT_PUBLIC_CREATOR_ID_1=
```

### Setup Prisma

Prisma does not read `.env.local`, so these commands load it through Node. They act on the database that `DATABASE_URL` in `.env.local` points to.

**For a new, empty database**, create the tables:

```shell
node --env-file=.env.local node_modules/prisma/build/index.js migrate deploy
```

**For a database that `prisma db push` already created**, first check that it matches the code. This only reads:

```shell
node --env-file=.env.local node_modules/prisma/build/index.js migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
```

Only if it says "No difference detected", record the first migration as applied. This does not change your own tables:

```shell
node --env-file=.env.local node_modules/prisma/build/index.js migrate resolve --applied 0_init
```

### Start the app

```shell
pnpm dev
```

### Run the tests

The tests write to a real database. They only accept a local one:

```shell
createdb learnify_test
TEST_DATABASE_URL=postgresql://localhost:5432/learnify_test pnpm test
```

## Available commands

| command          | description                              |
| :--------------- | :--------------------------------------- |
| `pnpm dev`       | Starts a development instance of the app |
| `pnpm build`     | Builds the app for production            |
| `pnpm lint`      | Runs ESLint                              |
| `pnpm typecheck` | Runs the TypeScript compiler             |
| `pnpm test`      | Runs the test suite                      |
