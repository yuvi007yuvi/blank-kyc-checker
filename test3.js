const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));
let wIdx = data.dictionaries.wards.indexOf('01-Birjapur');
let points = data.points.filter(p => p[2] === wIdx);

let lats = points.map(p => p[0]);
let lngs = points.map(p => p[1]);
console.log("Min lat:", Math.min(...lats), "Max lat:", Math.max(...lats));
console.log("Min lng:", Math.min(...lngs), "Max lng:", Math.max(...lngs));

console.log("Total points mapped to 01-Birjapur in JSON:", points.length);

let northPoints = points.filter(p => p[0] > 27.48);
console.log("Points north of 27.48:", northPoints.length);

let southPoints = points.filter(p => p[0] < 27.48);
console.log("Points south of 27.48 (Shanti Hyundai area):", southPoints.length);
