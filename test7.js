const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));

let routeStr = 'W10R1';
let rIdx = data.dictionaries.routes.indexOf(routeStr);

let points = data.points.filter(p => p[3] === rIdx);
console.log(`Found ${points.length} points for route W10R1`);
if (points.length > 0) {
    let p = points[0];
    console.log(`First point: wardIdx=${p[2]}, wardName=${data.dictionaries.wards[p[2]]}`);
}
