const fs = require('fs');
const readline = require('readline');

async function checkBlanks() {
    const kycInput = 'kyc_export_mathura_2026-03-16.csv';
    const kycFileStream = fs.createReadStream(kycInput);
    const rlKyc = readline.createInterface({ input: kycFileStream, crlfDelay: Infinity });

    let headers = null;
    let found = 0;

    for await (const line of rlKyc) {
        if (!headers) {
            headers = line.split(',').map(h => h.trim());
            continue;
        }

        let row = [];
        let cur = '';
        let inQuote = false;
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') inQuote = !inQuote;
            else if (char === ',' && !inQuote) { row.push(cur); cur = ''; }
            else cur += char;
        }
        row.push(cur);

        const kycDateIdx = headers.indexOf('KYC Date');
        const wardIdx = headers.indexOf('Ward');
        const idIdx = headers.indexOf('ID');

        let kycDateRaw = row[kycDateIdx];

        if (!kycDateRaw || kycDateRaw.trim() === '') {
            found++;
            console.log(`Found Blank: ID=${row[idIdx]}, Ward=${row[wardIdx]}, Date="${kycDateRaw}"`);
            if (found >= 20) break;
        }
    }
}

checkBlanks();
