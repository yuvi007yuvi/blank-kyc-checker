import json
import random

def add_colors_to_routes(geojson_path, output_path):
    with open(geojson_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # Vibrant colors
    colors = [
        "#f44336", "#e91e63", "#9c27b0", "#673ab7", "#3f51b5", 
        "#2196f3", "#03a9f4", "#00bcd4", "#009688", "#4caf50", 
        "#8bc34a", "#cddc39", "#ffeb3b", "#ffc107", "#ff9800", 
        "#ff5722", "#795548", "#607d8b", "#1abc9c", "#2ecc71", 
        "#3498db", "#9b59b6", "#34495e", "#f1c40f", "#e67e22", 
        "#e74c3c", "#95a5a6", "#d35400", "#c0392b", "#16a085"
    ]
    
    # Map route names to colors
    route_colors = {}
    
    for feature in data['features']:
        route_name = feature['properties'].get('route', 'unknown')
        if route_name not in route_colors:
            route_colors[route_name] = colors[len(route_colors) % len(colors)]
        
        feature['properties']['color'] = route_colors[route_name]
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f)

if __name__ == "__main__":
    routes_file = r"d:\DEVELOPMENT REPORTS\blank kyc checker\frontend\public\routes.geojson"
    add_colors_to_routes(routes_file, routes_file)
    print(f"Added colors to {routes_file}")
