// Made-up vehicles that fill the site until real ones are added. Every number here is invented.
import { ALL } from './checklist.js?v=6';

const rows = [
  ['Coupe', 'coupe', 'Cars', 24900, 2021, 34200, '#e5331f', '#ffc933', 1, 31, 4],
  ['Sedan', 'sedan', 'Cars', 17400, 2019, 52800, '#1f3fd0', '#ff8f6b', 2, 40, 5],
  ['SUV', 'suv', 'SUVs', 28700, 2020, 61500, '#12684f', '#c9b6ff', 1, 28, 7],
  ['Hatchback', 'hatch', 'Cars', 13200, 2018, 67900, '#f0a90c', '#9be3d0', 2, 36, 5],
  ['Minivan', 'van', 'Trucks and vans', 15900, 2017, 88300, '#b9bec6', '#ffb0c8', 2, 27, 7],
  ['Pickup', 'pickup', 'Trucks and vans', 26500, 2018, 79600, '#f1ead8', '#ff9f45', 1, 23, 5],
  ['Convertible', 'open', 'Cars', 18800, 2016, 45100, '#e5331f', '#bfe0ff', 3, 30, 4],
  ['Wagon', 'wagon', 'Cars', 19700, 2019, 58400, '#7a2436', '#ead7ae', 1, 33, 5],
  ['Compact', 'hatch', 'Cars', 14600, 2020, 39900, '#2b86cf', '#ffe27a', 1, 39, 5],
  ['Crossover', 'suv', 'SUVs', 27300, 2022, 28700, '#4a4b52', '#ffc2a1', 1, 32, 5],
];
export const samples = rows.map(([name, shape, type, price, year, miles, paint, stage, owners, mpg, seats]) =>
  ({ name, shape, type, price, year, miles, paint, stage, owners, mpg, seats, sale: null, notes: '', checks: ALL, visible: 1, sample: 1 }));
