const fs = require('fs');
const readline = require('readline');

async function test() {
    const stream = fs.createReadStream('kyc_export_mathura_2026-03-16.csv');
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    let headers;
    let counts = {};
    for await (const line of rl) {
        if (!headers) {
            headers = line.split(',').map(h => h.trim());
            continue;
        }

        let r = [];
        let cur = '';
        let inQuote = false;
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
                inQuote = !inQuote;
            } else if (char === ',' && !inQuote) {
                r.push(cur);
                cur = '';
            } else {
                cur += char;
            }
        }
        r.push(cur);

        const routeIdx = headers.indexOf('Route ID');
        const wardIdx = headers.indexOf('Ward');

        let route = r[routeIdx];
        let ward = r[wardIdx];
        if (route === 'W10R1') {
            counts[ward] = (counts[ward] || 0) + 1;
        }
    }
    console.log(counts);
}
test();
