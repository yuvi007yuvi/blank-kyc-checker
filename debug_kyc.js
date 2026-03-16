const fs = require('fs');
const readline = require('readline');

async function checkHeadersAndBlanks() {
    const kycInput = 'kyc_export_mathura_2026-03-16.csv';
    const kycFileStream = fs.createReadStream(kycInput);
    const rlKyc = readline.createInterface({ input: kycFileStream, crlfDelay: Infinity });

    let headers = null;
    let count = 0;

    for await (const line of rlKyc) {
        if (!headers) {
            headers = line.split(',').map(h => h.trim());
            console.log('Detected Headers:', headers);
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
        if (kycDateIdx === -1) {
            console.log('Error: "KYC Date" header not found!');
            break;
        }

        if (row.length < headers.length) {
            // console.log(`Short row detected at ${count+1}`);
        }

        let kycDateRaw = row[kycDateIdx];
        if (!kycDateRaw || kycDateRaw.trim() === '') {
            console.log(`Row ${count + 1} is BLANK. Data:`, row.slice(0, 5));
        }

        count++;
        if (count > 200000) break;
    }
}

checkHeadersAndBlanks();
