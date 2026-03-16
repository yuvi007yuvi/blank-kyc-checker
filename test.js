const fs = require('fs');
let data = JSON.parse(fs.readFileSync('frontend/public/poi_data.json', 'utf8'));

console.log("Wards in dictionary:", data.dictionaries.wards.slice(0, 30));
let idx1 = data.dictionaries.wards.indexOf('1');
let count1 = data.points.filter(p => p[2] === idx1).length;
console.log("Count of ward '1':", count1);
