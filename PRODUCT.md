# Product

<!-- impeccable:product-schema 1 -->

> Last updated December 27, 2026. Lines marked **(assumed)** were inferred from the prototype and have not been confirmed by the owner.

## Platform

web

## Users

- **Primary:** people searching the internet for a used car. Some specifically want to buy from a dealership because the vehicle has been inspected. **(assumed)** Most are on a phone.
- **Secondary:** the dealership's admin, who adds, edits, hides and removes vehicles, uploads pictures and updates contact details at `/admin`. **(assumed)** This is one person.

## Product Purpose

Show the used vehicles on the TM Automotive lot with their real pictures, year, miles and fixed price, and get a shopper to text the dealership to book an appointment.

**(assumed)** Success is a booked visit from a text, not time spent on the site.

## Positioning

- Vehicles are inspected and verified to be in working order before they are sold.
- The dealership tells the honest truth about each vehicle, including its flaws.
- The regular price is fixed. A vehicle can also be put on sale at a lower price.
- Each vehicle is one real used vehicle, so the site shows that vehicle rather than paint or wheel options.
- **Open:** who does the inspection, what it covers, and whether shoppers can see the results. Until that is known, say only that vehicles are inspected and verified to be in working order. Do not write "certified", "guaranteed", a number of inspection points, or anything that reads as a warranty.

## Operating Context

- A shopper browses the vehicles, looks at one from several angles, then picks a day and time. The site writes the text message, and the shopper sends it from their own messaging app.
- The site never sends or stores the booking. The dealership receives an ordinary text and replies by hand.
- The prototype runs on GitHub Pages from `docs/` on `main`, so every push to `main` goes live. A version with a real sign-in and shared database is in `src/`, for Cloudflare Workers, and has not been hosted.

## Capabilities and Constraints

- Plain HTML, CSS and JavaScript, with no framework or build step.
- On GitHub Pages, `/admin` is a demo: its sign-in protects nothing and changes stay in one browser.
- A vehicle without pictures is shown as a drawing.
- The admin chooses which vehicle is shown first, can set a sale price, and picks the weekdays visitors can book.
- A shopper can also ask a question by text without booking.
- Each vehicle has a 12-item first car checklist, ticked by the admin and shown to shoppers. New vehicles start with nothing ticked. The items are a draft in `docs/checklist.js`, **(assumed)** until the owner says what the inspection covers.
- `docs/guide.html` is a guide for first-time buyers with the same checklist. Things only the buyer can do are kept apart from the per-vehicle items.
- Prototype only for now; it is not for the public and asks search engines not to list it.
- The vehicle stage is approved and saved as the `version-2` branch. Do not redesign it, and never push to that branch.
- A 3D showroom is a separate experiment. If added, it is an optional button, and the current stage still loads for everyone.
- **Open:** legal business name, state, real phone, address and hours, fees added to the price, and how long texts are kept.

## Brand Commitments

- Name: TM Automotive, the dealership's real name.
- Voice: honest and plain about each vehicle.
- Logo: `docs/tm-logo.webp`, supplied by the owner.
- Words in use: "fixed price", "text to book", "on the lot".

## Evidence on Hand

- F-150 pictures, `docs/prototype-photos/f150-*.webp`: prototype only. The owner has said they must not be in the official version. Year, miles and price came from the owner.
- GTI pictures, `docs/prototype-photos/gti-*.webp`: public use in the prototype is approved. **(assumed)** Not for the official version. Year, miles and price are made up.
- The ten other vehicles in `docs/samples.js` are invented, as are the phone number, address and hours.
- The sample vehicles have no inspection records. Their checklists are fully ticked at the owner's request, and must always be labeled as samples.
- There are no reviews, sales figures, awards, warranties or financing offers. Do not invent any.

## Product Principles

1. Show the actual vehicle, using its own pictures and numbers.
2. Every vehicle leads to one action: text to book an appointment.
3. State the price plainly, and never imply it is a starting point for haggling.
4. Label anything made up until real details replace it.
5. Tell the truth about condition. Show wear and damage openly, as the F-150's tailgate dent is shown now.
6. Back up the inspection claim with real details for that vehicle, or keep the claim simple.

## Accessibility & Inclusion

- The owner asked for labeled forms, described images and screen reader access. Keep the site and admin usable by keyboard and screen reader.
- Respect the reduced-motion setting.
- No formal standard has been chosen, and the site should not claim compliance with one.
