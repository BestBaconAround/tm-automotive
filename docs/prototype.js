// Two photographed vehicles for the GitHub Pages prototype only.
// The pictures are NOT for the official site: delete this file, its import in demo.js and prototype-photos/ before launch.
const photos = (car, cut) => cut.map(([w, h], i) => ({ id: `prototype-photos/${car}-${i + 1}.webp`, w, h, cut: 1 }));
export const prototypes = [
  { id: 'prototype-f150', name: 'F-150', shape: 'pickup', type: 'Trucks and vans', price: 12990, year: 2012, miles: 142213, paint: '#5d5a5e', stage: '#6ec6ff',
    owners: null, mpg: null, seats: null, notes: 'FX4, extended cab.\nDent in the tailgate and worn paint on the hood.', visible: 1, sample: 1,
    photos: photos('f150', [[1199, 423], [1217, 594], [883, 770], [1109, 755], [925, 793], [1189, 645]]) },
  { id: 'prototype-gti', name: 'GTI', shape: 'hatch', type: 'Cars', price: 16490, year: 2017, miles: 78400, paint: '#2e3033', stage: '#e4eaf1',
    owners: null, mpg: null, seats: 5, notes: 'Volkswagen Golf GTI. Year, miles and price are made up.', visible: 1, sample: 1,
    photos: photos('gti', [[1301, 638], [1209, 779], [1304, 903], [1243, 700]]) },
];
