# TM Automotive

The dealership website, with a private page at `/admin` for managing the vehicles.

It runs on Cloudflare Workers. The pages are in `public/`, the sign-in and vehicle storage are in `src/index.js`, and the data lives in a Cloudflare D1 database that is created and filled with ten made-up vehicles the first time the site runs.

## The site is locked by default

Nobody can see anything without signing in at `/admin`. To open it, sign in and tick **Open the site to the public** under Contact details.

## Run it on your computer

You need Node.js 22 or newer.

1. `npm install`
2. Copy `.dev.vars.example` to `.dev.vars` and put a password of 12 characters or more in it.
3. `npm run dev`, then open the address it prints.

The username is `admin`. Vehicles added here stay on your computer.

## Put it online

1. Create a free account at https://dash.cloudflare.com
2. Go to **Workers & Pages**, create an application, and connect this GitHub repository. The deploy command is `npx wrangler deploy`.
3. In the new Worker's **Settings > Variables and Secrets**, add a secret named `ADMIN_PASSWORD` with 12 characters or more. Sign-in stays off until it is set.

After that, each push to `main` updates the site. Changing `ADMIN_PASSWORD` signs everyone out.

## Tests

`npm test` starts a temporary copy of the site and checks the lock, sign-in, vehicles, pictures and settings.
