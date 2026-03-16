const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));

console.log("Ward Route mapping for 01-Birjapur:", data.wardRoutesMapping['01-Birjapur']);

// Find ward index for 01-Birjapur
let wIdx = data.dictionaries.wards.indexOf('01-Birjapur');
console.log("Ward index for 01-Birjapur:", wIdx);

// List first 5 routes found in POIs for this ward
let routeIdxs = new Set();
let count = 0;
for (let p of data.points) {
    if (p[2] === wIdx) {
        routeIdxs.add(p[3]);
        if (count === 0) {
            console.log(`First point lat: ${p[0]} lng: ${p[1]}`);
        }
        count++;
    }
}

console.log("Routes actually found in POIs for this ward:");
for (let rIdx of routeIdxs) {
    console.log("Route:", data.dictionaries.routes[rIdx]);
}

console.log("Total POIs for 01-Birjapur:", count);
