const fs = require('fs');
const path = require('path');
const readline = require('readline');

async function processRoutes() {
    const wardsInput = 'mathura_2026-03-16 (1).csv';
    const kmlDir = 'mathura_2026-03-16';
    const outputGeoJson = 'frontend/public/routes.geojson';

    console.log('Reading Wards mapping...');
    const routeToWard = {};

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
                routeToWard[route] = ward;
            }
        }
    }

    console.log('Processing KML files...');
    const files = fs.readdirSync(kmlDir).filter(f => f.endsWith('.kml'));

    const features = [];

    for (const file of files) {
        const routeId = file.replace('.kml', '');
        const ward = routeToWard[routeId] || 'Unknown';

        let content = fs.readFileSync(path.join(kmlDir, file), 'utf8');

        // Quick and dirty string extraction for <coordinates>
        let coordsMatch = content.match(/<coordinates>([\s\S]*?)<\/coordinates>/);
        if (!coordsMatch) continue;

        let parts = coordsMatch[1].trim().split(/\s+/);
        let coordinates = [];
        for (let pt of parts) {
            let cl = pt.split(',');
            if (cl.length >= 2) {
                let lng = parseFloat(cl[0]);
                let lat = parseFloat(cl[1]);
                if (!isNaN(lng) && !isNaN(lat)) {
                    coordinates.push([lng, lat]);
                }
            }
        }

        if (coordinates.length > 1) {
            features.push({
                type: 'Feature',
                properties: {
                    route: routeId,
                    ward: ward
                },
                geometry: {
                    type: 'LineString',
                    coordinates: coordinates
                }
            });
        }
    }

    const geojson = {
        type: 'FeatureCollection',
        features: features
    };

    fs.writeFileSync(outputGeoJson, JSON.stringify(geojson));
    console.log('Saved ' + features.length + ' routes to ' + outputGeoJson);
}

processRoutes().catch(console.error);
