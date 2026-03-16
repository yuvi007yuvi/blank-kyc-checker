const fs = require('fs');
const readline = require('readline');

async function test() {
    const kycFileStream = fs.createReadStream('kyc_export_mathura_2026-03-16.csv');
    const rlKyc = readline.createInterface({ input: kycFileStream, crlfDelay: Infinity });

    let headers;
    let count = 0;
    for await (const line of rlKyc) {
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

        const wardIdx = headers.indexOf('Ward');
        const routeIdx = headers.indexOf('Route ID');

        let route = r[routeIdx];
        let ward = r[wardIdx];
        if (route === 'W10R1') {
            console.log(`Route: ${route}, Ward: ${ward}`);
            count++;
            if (count > 5) break;
        }
    }
}
test();
