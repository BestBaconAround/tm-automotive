# TM Automotive

The dealership website, with a private page at `/admin` for managing the vehicles.

The pages are in `docs/`. They run in two places:

- **GitHub Pages: the prototype.** There is no server, so `/admin` is a demo. The sign-in is `admin` / `admin`, it protects nothing, and every change stays in the browser that made it. Do not type a real password there.
- **Cloudflare Workers: the real thing, for later.** `src/index.js` adds a real sign-in and a shared database, so changes show up for everyone. The home page, vehicles and pictures are locked until the admin ticks **Open the site to the public**. The sign-in page and the policies can always be seen. The files listed in `docs/.assetsignore` are for the prototype only and are never sent to Cloudflare.

## Turn on GitHub Pages

In **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/docs`. The site appears at https://bestbaconaround.github.io/tm-automotive/ with the admin page at `/admin`.

GitHub lets browsers keep files for 10 minutes. After changing any style or script, raise the `?v=` number everywhere it appears in `docs/*.html` and `docs/*.js`, so nobody gets a mix of old and new files. All of them must have the same number, and `npm test` checks that. To go from 4 to 5:

`sed -i 's/?v=4\b/?v=5/g' docs/*.html docs/*.js`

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
- Delete `docs/prototype.js` and `docs/prototype-photos/`. In `docs/demo.js`, also remove the line that imports `prototype.js` and the `...structuredClone(prototypes), ` that uses it, or the GitHub Pages demo stops working.
- Decide on the 3D showroom. To drop it, delete `docs/showroom-test.html`, `docs/showroom.js` and `docs/showroom.css`, and its section in `docs/privacy.html`. To keep it, first take the F-150 out of the Spline scene, publish the scene again, take the showroom files out of `docs/.assetsignore`, and allow Spline's addresses in `docs/_headers`.

## The front and center car

At the top of `/admin`, choose which vehicle visitors see first: the newest, the most expensive, the one on sale, or one you pick. If several are on sale, the one with the biggest savings in dollars shows. If none are, or your pick is hidden or deleted, the most expensive shows. A link to a specific vehicle still opens on that vehicle.

To put a vehicle on sale, edit it and fill in its sale price. Empty the field to end the sale.

## The first car checklist

The guide, every vehicle and the admin page share one list, in `docs/checklist.js`. To tick boxes for a vehicle, edit it at `/admin`. New vehicles start with nothing ticked, and shoppers see which boxes are ticked and which aren't. Samples show every box ticked, labeled as a sample. Saving a sample turns it into a real vehicle with empty boxes.

Like the policies, `docs/guide.html` can be seen even while the site is locked. At launch, take out its `robots` line so search engines can list it.

## Tests

`npm test` starts a temporary copy of the site and checks the lock, file versions, sign-in, vehicles, pictures, sale prices, checklists, the front car and settings.
