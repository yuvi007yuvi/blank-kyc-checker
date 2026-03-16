const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));

let points = data.points.filter(p => data.dictionaries.wards[p[2]] === '69-Ratan Chhatri' && data.dictionaries.routes[p[3]] === 'W10R1');
console.log(`Found ${points.length} points for 69-Ratan Chhatri + W10R1`);

let points2 = data.points.filter(p => data.dictionaries.wards[p[2]] === '69-Ratan Chhatri' && data.dictionaries.routes[p[3]] !== '');
for (let p of points2.slice(0, 5)) {
    console.log(`69-Ratan Chhatri points: route=${data.dictionaries.routes[p[3]]}`);
}
