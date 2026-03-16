const fs = require('fs');
const readline = require('readline');

async function processData() {
    const wardsInput = 'mathura_2026-03-16 (1).csv';
    const kycInput = 'kyc_export_mathura_2026-03-16.csv';
    const outputJson = 'frontend/public/poi_data.json';

    console.log('Reading Wards mapping...');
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

    console.log('Processing KYC records into optimized JSON...');
    // Find indices based on headers
    const kycFileStream = fs.createReadStream(kycInput);
    const rlKyc = readline.createInterface({ input: kycFileStream, crlfDelay: Infinity });

    let headers = null;
    const data = [];

    // Create an indexed list of values for compression
    const wardIndexMap = new Map();
    const routeIndexMap = new Map();
    const typeIndexMap = new Map();
    let wId = 0, rId = 0, tId = 0;

    let buffer = '';
    for await (const line of rlKyc) {
        if (!headers) {
            headers = line.split(',').map(h => h.trim());
            continue;
        }

        // Handle Potential Multi-line CSV rows
        buffer += (buffer ? '\n' : '') + line;

        let row = [];
        let cur = '';
        let inQuote = false;
        for (let i = 0; i < buffer.length; i++) {
            const char = buffer[i];
            if (char === '"') inQuote = !inQuote;
            else if (char === ',' && !inQuote) { row.push(cur); cur = ''; }
            else cur += char;
        }
        row.push(cur);

        // If we don't have enough columns, we might be in the middle of a quoted multi-line value
        if (row.length < headers.length && inQuote) {
            continue;
        }
        // Reset buffer for next record
        buffer = '';

        const latIdx = headers.indexOf('Latitude');
        const lngIdx = headers.indexOf('Longitude');
        const wardIdx = headers.indexOf('Ward');
        const routeIdx = headers.indexOf('Route ID');
        const typeIdx = headers.indexOf('Property Type');
        const nameIdx = headers.indexOf('Name');
        const kycDateIdx = headers.indexOf('KYC Date');

        let lat = row[latIdx];
        let lng = row[lngIdx];
        let wardRaw = row[wardIdx];
        let ward = wardNumToName[wardRaw] || wardRaw;
        let route = row[routeIdx];
        let type = row[typeIdx];
        let name = row[nameIdx];
        let kycDateRaw = row[kycDateIdx];

        if (!lat || !lng || !ward) continue;

        let fLat = parseFloat(lat);
        let fLng = parseFloat(lng);
        if (isNaN(fLat) || isNaN(fLng)) continue;

        // ACCURATE BLANK CHECK (Focused on Route Assignment):
        // A record is "Blank" if Route ID is missing.
        let isBlank = (!route || route.trim() === '') ? 1 : 0;

        // dictionary encoding
        if (!wardIndexMap.has(ward)) wardIndexMap.set(ward, wId++);
        if (!routeIndexMap.has(route)) routeIndexMap.set(route, rId++);
        if (!typeIndexMap.has(type)) typeIndexMap.set(type, tId++);

        // Round coordinates slightly to save space (1e-5 is ~1.1m precision)
        fLat = Math.round(fLat * 100000) / 100000;
        fLng = Math.round(fLng * 100000) / 100000;

        data.push([
            fLat,
            fLng,
            wardIndexMap.get(ward),
            routeIndexMap.get(route),
            typeIndexMap.get(type),
            (name || '').trim(),
            isBlank
        ]);
    }

    // Reverse maps for JSON
    const wardsList = Array.from(wardIndexMap.keys());
    const routesList = Array.from(routeIndexMap.keys());
    const typesList = Array.from(typeIndexMap.keys());

    const result = {
        dictionaries: {
            wards: wardsList,
            routes: routesList,
            types: typesList
        },
        points: data,
        wardRoutesMapping: wardToRoutes
    };

    const blankCount = data.filter(p => p[6] === 1).length;
    const assignedCount = data.length - blankCount;

    fs.writeFileSync(outputJson, JSON.stringify(result));
    console.log('--- DATA SUMMARY ---');
    console.log('Total Records: ' + data.length);
    console.log('Assigned (Has Route): ' + assignedCount);
    console.log('Blank (No Route): ' + blankCount);
    console.log('Saved optimized data to ' + outputJson);
}

processData().catch(console.error);
