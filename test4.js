const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));
let wIdx = data.dictionaries.wards.indexOf('01-Birjapur');
let points = data.points.filter(p => p[2] === wIdx);

let routes = {};
for (let p of points) {
    let r = data.dictionaries.routes[p[3]];
    if (!routes[r]) routes[r] = [];
    routes[r].push(p);
}

for (let r in routes) {
    let pts = routes[r];
    let north = pts.filter(p => p[0] > 27.48).length;
    let south = pts.filter(p => p[0] <= 27.48).length;
    console.log(`Route ${r}: ${pts.length} points (North: ${north}, South: ${south})`);
}
