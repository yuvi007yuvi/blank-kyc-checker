import xml.etree.ElementTree as ET
import json
import re
import os

def get_ward_mapping(poi_data_path):
    with open(poi_data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    wards = data['dictionaries']['wards']
    mapping = {}
    for w in wards:
        match = re.match(r'^(\d+)', w)
        if match:
            num = int(match.group(1))
            mapping[num] = w
    return mapping

def kml_to_geojson(kml_path, output_path, poi_data_path):
    ward_mapping = get_ward_mapping(poi_data_path)
    tree = ET.parse(kml_path)
    root = tree.getroot()
    
    # KML namespaces
    ns = {'kml': 'http://www.opengis.net/kml/2.2'}
    
    colors = [
        "#f44336", "#e91e63", "#9c27b0", "#673ab7", "#3f51b5", 
        "#2196f3", "#03a9f4", "#00bcd4", "#009688", "#4caf50", 
        "#8bc34a", "#cddc39", "#ffeb3b", "#ffc107", "#ff9800", 
        "#ff5722", "#795548", "#607d8b", "#1abc9c", "#2ecc71", 
        "#3498db", "#9b59b6", "#34495e", "#f1c40f", "#e67e22", 
        "#e74c3c", "#95a5a6", "#d35400", "#c0392b", "#16a085"
    ]
    
    features = []
    
    for idx, placemark in enumerate(root.findall('.//kml:Placemark', ns)):
        name_elem = placemark.find('kml:name', ns)
        name = name_elem.text if name_elem is not None else "Unknown"
        
        # Extract number from name like "70,BihariPura [2:Polygon]"
        num_match = re.match(r'^(\d+)', name)
        normalized_name = name
        if num_match:
            num = int(num_match.group(1))
            normalized_name = ward_mapping.get(num, name)
            
        color = colors[idx % len(colors)]
        
        polygon = placemark.find('.//kml:Polygon', ns)
        if polygon is not None:
            coord_elem = polygon.find('.//kml:coordinates', ns)
            if coord_elem is not None:
                coords_text = coord_elem.text.strip()
                coords = []
                for line in coords_text.split():
                    parts = line.split(',')
                    if len(parts) >= 2:
                        coords.append([float(parts[0]), float(parts[1])])
                
                if coords:
                    # Polygons in GeoJSON need to be wrapped in another array
                    features.append({
                        "type": "Feature",
                        "id": idx,
                        "properties": {
                            "name": normalized_name,
                            "original_name": name,
                            "color": color
                        },
                        "geometry": {
                            "type": "Polygon",
                            "coordinates": [coords]
                        }
                    })
    
    geojson = {
        "type": "FeatureCollection",
        "features": features
    }
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(geojson, f)

if __name__ == "__main__":
    kml_file = r"d:\DEVELOPMENT REPORTS\blank kyc checker\map-mathura.kml"
    poi_data = r"d:\DEVELOPMENT REPORTS\blank kyc checker\frontend\public\poi_data.json"
    output_file = r"d:\DEVELOPMENT REPORTS\blank kyc checker\frontend\public\ward_boundaries.geojson"
    kml_to_geojson(kml_file, output_file, poi_data)
    print(f"Converted {kml_file} to {output_file}")
