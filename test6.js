const fs = require('fs');
const readline = require('readline');

async function test() {
    const wardsInput = 'mathura_2026-03-16 (1).csv';
    const wardToRoutes = {};
    const wardNumToName = {};

    if (fs.existsSync(wardsInput)) {
        const wardFileStream = fs.createReadStream(wardsInput);
        const rlWard = readline.createInterface({ input: wardFileStream, crlfDelay: Infinity });
        let isFirst = true;
        for await (const line of rlWard) {
            if (isFirst) {
                isFirst = false;
                continue;
            }
            const parts = line.split(',');
            if (parts.length >= 2) {
                let ward = parts[0].trim();
                let route = parts[1].trim();

                let match = ward.match(/^0*(\d+)/);
                if (match) {
                    wardNumToName[match[1]] = ward;
                }

                if (!wardToRoutes[ward]) wardToRoutes[ward] = [];
                wardToRoutes[ward].push(route);
            }
        }
    }

    console.log(wardNumToName);
}
test();
