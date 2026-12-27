# TM Automotive

The dealership website, with a private page at `/admin` for managing the vehicles.

The pages are in `docs/`. They run in two places:

- **GitHub Pages: the prototype.** There is no server, so `/admin` is a demo. The sign-in is `admin` / `admin`, it protects nothing, and every change stays in the browser that made it. Do not type a real password there.
- **Cloudflare Workers: the real thing, for later.** `src/index.js` adds a real sign-in and a shared database, so changes show up for everyone. The whole site is locked until the admin ticks **Open the site to the public**.

## Turn on GitHub Pages

In **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/docs`. The site appears at https://bestbaconaround.github.io/tm-automotive/ with the admin page at `/admin`.

GitHub lets browsers keep files for 10 minutes. After changing a style or script, raise the `?v=` number on its links in `docs/*.html`, so nobody sees a new page with old styles.

## Run the full version on your computer

You need Node.js 22 or newer.

1. `npm install`
2. Copy `.dev.vars.example` to `.dev.vars` and put a password of 12 characters or more in it.
3. `npm run dev`, then open the address it prints.

The username is `admin`. Vehicles added here stay on your computer.

## Put the full version online

1. Create a free account at https://dash.cloudflare.com
2. Go to **Workers & Pages**, create an application, and connect this GitHub repository. The deploy command is `npx wrangler deploy`.
3. In the new Worker's **Settings > Variables and Secrets**, add a secret named `ADMIN_PASSWORD` with 12 characters or more. Sign-in stays off until it is set.

After that, each push to `main` updates the site. Changing `ADMIN_PASSWORD` signs everyone out.

## Before the official launch

- Fill in the highlighted parts of `docs/privacy.html` and `docs/terms.html`, update the hosting section, and have a lawyer review both.
- If you add analytics or ads, turn the notice in `docs/cookies.js` into a real choice made before they load.
- Delete `docs/prototype.js` and `docs/prototype-photos/`.

## The front and center car

At the top of `/admin`, choose which vehicle visitors see first: the newest, the most expensive, the one on sale, or one you pick. If several are on sale, the one with the biggest savings in dollars shows. If none are, or your pick is hidden or deleted, the most expensive shows. A link to a specific vehicle still opens on that vehicle.

To put a vehicle on sale, edit it and fill in its sale price. Empty the field to end the sale.

## Tests

`npm test` starts a temporary copy of the site and checks the lock, sign-in, vehicles, pictures, sale prices, the front car and settings.
