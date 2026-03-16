const fs = require('fs');
const readline = require('readline');

async function checkKycDates() {
    const kycInput = 'kyc_export_mathura_2026-03-16.csv';
    const kycFileStream = fs.createReadStream(kycInput);
    const rlKyc = readline.createInterface({ input: kycFileStream, crlfDelay: Infinity });

    let headers = null;
    let blankCount = 0;
    let assignedCount = 0;
    let rowCount = 0;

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
        let kycDateRaw = row[kycDateIdx];

        if (!kycDateRaw || kycDateRaw.trim() === '') {
            blankCount++;
        } else {
            assignedCount++;
        }
        rowCount++;

        if (rowCount < 10) {
            console.log(`Row ${rowCount}: KYC Date = "${kycDateRaw}" -> ${(!kycDateRaw || kycDateRaw.trim() === '') ? 'BLANK' : 'ASSIGNED'}`);
        }
    }

    console.log(`\nResults:`);
    console.log(`Total Rows: ${rowCount}`);
    console.log(`Blank KYC: ${blankCount}`);
    console.log(`Assigned KYC: ${assignedCount}`);
}

checkKycDates();
