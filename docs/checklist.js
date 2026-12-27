// The first car checklist. The guide, each vehicle on the site and the admin page all read this one list,
// so editing it here changes it everywhere. `label` is what a tick means, `how` tells a shopper how to check it.
// Changing what an item means? Give it a new id, so vehicles ticked under the old meaning start unticked.
export const CHECKS = [
  { title: 'Papers and history', items: [
    ['title', 'Title is clean and ready to sign over', 'Ask to see the title. Look for words like salvage, rebuilt or flood, and match its VIN to the one at the lower left of the windshield.'],
    ['history', 'Vehicle history report read', 'Look for accidents, flood damage and miles that don\'t add up. A report usually won\'t show mechanical problems, so it doesn\'t replace an inspection.'],
    ['recalls', 'No open safety recalls when we looked', 'Type the 17-character VIN into <a href="https://www.nhtsa.gov/recalls">nhtsa.gov/recalls</a>. Recall repairs are free at that brand\'s dealership.'],
    ['flaws', 'Known flaws are pictured or written down', 'Walk around the car in daylight. Every dent, scratch and stain you find should already be in the listing. If one isn\'t, ask why.'],
  ] },
  { title: 'Under the hood and on the ground', items: [
    ['starts', 'Starts cold with no warning lights', 'Ask for the engine to be cold when you arrive. Warning lights should come on with the key, then go out once it\'s running.'],
    ['leaks', 'No leaks found', 'Look at the ground where the car was parked, then under the hood. Look again after your drive.'],
    ['tires', 'Tires have safe tread and even wear', 'Put a penny in the tread with Lincoln\'s head upside down. If you can see the top of his head, the tire needs replacing. Wear on one edge can mean an alignment problem.'],
    ['brakes', 'Brakes stop straight and quiet', 'On a clear road, brake firmly. The car shouldn\'t pull, shake, squeal or grind.'],
  ] },
  { title: 'Inside and on the road', items: [
    ['lights', 'Lights, signals and wipers work', 'Turn on each one while a friend walks around the car. Include the brake lights and reverse lights.'],
    ['air', 'Heat and air conditioning work', 'Try both, whatever the season, and give each a few minutes.'],
    ['belts', 'Every seat belt latches and locks', 'Click in each belt, then tug it sharply. It should lock. The airbag light should go out after you start the car.'],
    ['drive', 'Test driven with no problems found', 'Drive in town and on a highway. Listen with the radio off, and feel for slipping or hard shifts.'],
  ] },
];
const IDS = CHECKS.flatMap(g => g.items.map(([id]) => id));
export const TOTAL = IDS.length;
/** A vehicle keeps its ticks as text, such as "title,brakes". Anything not on the list is dropped. */
export const ticked = checks => { const has = String(checks ?? '').split(','); return IDS.filter(id => has.includes(id)); };
export const ALL = IDS.join();
