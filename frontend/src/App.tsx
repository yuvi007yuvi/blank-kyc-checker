import { useEffect, useRef, useState, useMemo } from 'react';
import maplibregl from 'maplibre-gl';
import { MapPin, Navigation } from 'lucide-react';
import type { Feature, Point } from 'geojson';

interface PoiData {
  dictionaries: {
    wards: string[];
    routes: string[];
    types: string[];
  };
  points: any[]; // [lat, lng, wardIdx, routeIdx, typeIdx, name, isBlank]
  wardRoutesMapping: Record<string, string[]>;
}

function App() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [data, setData] = useState<PoiData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mapLoaded, setMapLoaded] = useState(false);

  const [selectedPoiWard, setSelectedPoiWard] = useState<string>('all');
  const [selectedPoiRoute, setSelectedPoiRoute] = useState<string>('all');
  const [selectedPoiType, setSelectedPoiType] = useState<string>('all');

  const [selectedMapWard, setSelectedMapWard] = useState<string>('all');
  const [selectedMapRoute, setSelectedMapRoute] = useState<string>('all');

  const [showPOIs, setShowPOIs] = useState<boolean>(true);
  const [showRoutes, setShowRoutes] = useState<boolean>(true);
  const [showWards, setShowWards] = useState<boolean>(true);

  const [viewStats, setViewStats] = useState({ totalPoints: 0, visiblePoints: 0, blankPoints: 0 });

  // Load Data
  useEffect(() => {
    fetch('/poi_data.json?v=' + Date.now())
      .then(res => res.json())
      .then((json: PoiData) => {
        setData(json);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to load POI data:', err);
        setIsLoading(false);
      });
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainer.current || !data || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          'satellite': {
            type: 'raster',
            tiles: [
              'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
            ],
            tileSize: 256
          }
        },
        layers: [
          {
            id: 'satellite-layer',
            type: 'raster',
            source: 'satellite',
            minzoom: 0,
            maxzoom: 22
          }
        ]
      },
      center: [77.67, 27.49], // Mathura Coordinates approx
      zoom: 11,
      minZoom: 4,
      pitch: 0,
    });

    mapRef.current = map;

    map.on('load', async () => {
      // 1. Bulletproof SVG Marker Loading
      const loadMarker = async (id: string, url: string) => {
        try {
          const img = new Image();
          img.src = url;
          await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
          
          if (img.width > 0) {
            const canvas = document.createElement('canvas');
            canvas.width = 40; // Slightly larger for clarity
            canvas.height = 40;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, 40, 40);
              const imageData = ctx.getImageData(0, 0, 40, 40);
              if (!map.hasImage(id)) {
                map.addImage(id, imageData, { pixelRatio: 1 });
              }
            }
          }
        } catch (err) {
          console.error(`Failed to load marker ${id}:`, err);
        }
      };

      await Promise.all([
        loadMarker('marker-red', '/marker-red.svg'),
        loadMarker('marker-green', '/marker-green.svg')
      ]);

      map.addSource('pois', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: []
        },
        cluster: true,
        clusterMaxZoom: 13, // Break into pins earlier (Zoom 14+)
        clusterRadius: 40
      });

      // Routes Map Data
      map.addSource('routes', {
        type: 'geojson',
        data: '/routes.geojson?v=' + Date.now()
      });

      map.addSource('ward-boundaries', {
        type: 'geojson',
        data: '/ward_boundaries.geojson?v=' + Date.now()
      });

      map.addLayer({
        id: 'routes-layer',
        type: 'line',
        source: 'routes',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          'visibility': showRoutes ? 'visible' : 'none'
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 4,
          'line-opacity': 0.8
        }
      });

      // Ward Boundaries (Fill)
      map.addLayer({
        id: 'ward-boundaries-fill',
        type: 'fill',
        source: 'ward-boundaries',
        layout: {
          'visibility': showWards ? 'visible' : 'none'
        },
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            0.5,
            0.15
          ]
        }
      });

      // Ward Boundaries (Lines)
      map.addLayer({
        id: 'ward-boundaries-layer',
        type: 'line',
        source: 'ward-boundaries',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          'visibility': showWards ? 'visible' : 'none'
        },
        paint: {
          'line-color': '#ffffff',
          'line-width': 2,
          'line-opacity': 0.8
        }
      });

      // Clusters
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: 'pois',
        filter: ['has', 'point_count'],
        layout: {
          'visibility': showPOIs ? 'visible' : 'none'
        },
        paint: {
          'circle-color': [
            'step',
            ['get', 'point_count'],
            '#3b82f6',
            100,
            '#2563eb',
            750,
            '#1d4ed8'
          ],
          'circle-radius': [
            'step',
            ['get', 'point_count'],
            15,
            100,
            20,
            750,
            25
          ],
          'circle-opacity': 0.8,
          'circle-stroke-width': 2,
          'circle-stroke-color': 'rgba(255,255,255,0.4)',
        }
      });

      // Cluster count
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'pois',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-size': 12,
          'visibility': showPOIs ? 'visible' : 'none'
        },
        paint: {
          'text-color': '#ffffff'
        }
      });

      // Use Symbol Layer for Pins
      map.addLayer({
        id: 'unclustered-point',
        type: 'symbol',
        source: 'pois',
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': [
            'case',
            ['get', 'isBlank'],
            'marker-red',
            'marker-green'
          ],
          'icon-size': 0.8,
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'visibility': showPOIs ? 'visible' : 'none'
        }
      });

      // Popup on unclustered points
      map.on('click', 'unclustered-point', (e) => {
        if (!e.features || e.features.length === 0) return;
        const coordinates = (e.features[0].geometry as Point).coordinates.slice();
        const p = e.features[0].properties;

        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
          coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }

        new maplibregl.Popup()
          .setLngLat(coordinates as [number, number])
          .setHTML(`
            <div class="popup-title">${p?.name || 'Unknown Location'}</div>
            <div class="popup-subtitle">${p?.type}</div>
            <div class="popup-row">
              <span class="popup-label">Ward</span>
              <span class="popup-value">${p?.ward}</span>
            </div>
            <div class="popup-row">
              <span class="popup-label">Route</span>
              <span class="popup-value">${p?.route}</span>
            </div>
            <div class="popup-row" style="margin-top: 8px; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 8px;">
              <span class="status-badge" style="background: ${p?.isBlank ? '#fff1f2' : '#f0fdf4'}; color: ${p?.isBlank ? '#e11d48' : '#16a34a'}; border: 1px solid ${p?.isBlank ? '#fecdd3' : '#bbf7d0'}; padding: 4px 8px; border-radius: 6px; font-weight: 600; font-size: 11px;">
                ${p?.isBlank ? 'BLANK KYC' : 'ASSIGNED'}
              </span>
            </div>
          `)
          .addTo(map);
      });

      // Zoom on cluster click
      map.on('click', 'clusters', async (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0].properties.cluster_id;
        try {
          const zoom = await (map.getSource('pois') as maplibregl.GeoJSONSource).getClusterExpansionZoom(clusterId);
          map.easeTo({
            center: (features[0].geometry as Point).coordinates as [number, number],
            zoom: zoom
          });
        } catch (err) {
          console.error(err);
        }
      });

      map.on('mouseenter', 'clusters', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'clusters', () => { map.getCanvas().style.cursor = ''; });
      map.on('mouseenter', 'unclustered-point', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'unclustered-point', () => { map.getCanvas().style.cursor = ''; });

      setMapLoaded(true);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapLoaded(false);
      }
    };

  }, [data]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current || !data) return;
    const map = mapRef.current;

    // Filter points in memory to feed into the cluster source
    let filteredPoints = data.points;
    const selectedPoiWardIdx = data.dictionaries.wards.indexOf(selectedPoiWard);
    const selectedPoiRouteIdx = data.dictionaries.routes.indexOf(selectedPoiRoute);
    const selectedPoiTypeIdx = data.dictionaries.types.indexOf(selectedPoiType);

    if (selectedPoiWard !== 'all') {
      filteredPoints = filteredPoints.filter(p => p[2] === selectedPoiWardIdx);
    }
    if (selectedPoiRoute !== 'all') {
      filteredPoints = filteredPoints.filter(p => p[3] === selectedPoiRouteIdx);
    }
    if (selectedPoiType !== 'all') {
      filteredPoints = filteredPoints.filter(p => p[4] === selectedPoiTypeIdx);
    }

    // We now handle visibility via MapLibre layout properties instead of empty data
    // to allow stats to remain visible even when layers are hidden.

    const features: Feature<Point>[] = filteredPoints.map((p: any) => {
      const isRecordBlank = p[6] === 1 || data.dictionaries.routes[p[3]] === '';
      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [p[1], p[0]]
        },
        properties: {
          ward: data.dictionaries.wards[p[2]],
          route: data.dictionaries.routes[p[3]],
          type: data.dictionaries.types[p[4]],
          name: p[5],
          isBlank: isRecordBlank,
          icon: isRecordBlank ? 'marker-red' : 'marker-green'
        }
      };
    });

    const blankCount = features.filter(f => f.properties?.isBlank).length;

    const source = map.getSource('pois') as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features
      });
      setViewStats({ totalPoints: data.points.length, visiblePoints: features.length, blankPoints: blankCount });
    }

    // Direct Visibility Control
    const poiLayers = ['unclustered-point', 'unclustered-point-dot', 'clusters', 'cluster-count'];
    poiLayers.forEach(layerId => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', showPOIs ? 'visible' : 'none');
      }
    });

    const sourceObj = map.getSource('pois') as any;
    if (sourceObj && sourceObj.clusterMaxZoom !== 14) {
       // Optional: We can't change cluster settings on the fly easily without re-adding source, 
       // but we ensure the visibility logic above captures everything.
    }

    // Filter Routes Layer independently
    const routeFilter: any[] = ['all'];
    if (selectedMapWard !== 'all') {
      routeFilter.push(['==', ['get', 'ward'], selectedMapWard]);
    }
    if (selectedMapRoute !== 'all') {
      routeFilter.push(['==', ['get', 'route'], selectedMapRoute]);
    }

    if (map.getLayer('routes-layer')) {
      if (!showRoutes) {
        map.setLayoutProperty('routes-layer', 'visibility', 'none');
      } else {
        map.setLayoutProperty('routes-layer', 'visibility', 'visible');
        if (routeFilter.length === 1) {
          map.setFilter('routes-layer', null);
        } else {
          map.setFilter('routes-layer', routeFilter as maplibregl.FilterSpecification);
        }
      }
    }

    // Ward Boundaries Visibility and Filter
    if (map.getLayer('ward-boundaries-layer')) {
      if (!showWards) {
        map.setLayoutProperty('ward-boundaries-layer', 'visibility', 'none');
        map.setLayoutProperty('ward-boundaries-fill', 'visibility', 'none');
      } else {
        map.setLayoutProperty('ward-boundaries-layer', 'visibility', 'visible');
        map.setLayoutProperty('ward-boundaries-fill', 'visibility', 'visible');

        if (selectedMapWard !== 'all') {
          const wardFilter = ['==', ['get', 'name'], selectedMapWard];
          map.setFilter('ward-boundaries-layer', wardFilter as maplibregl.FilterSpecification);
          map.setFilter('ward-boundaries-fill', wardFilter as maplibregl.FilterSpecification);
        } else {
          map.setFilter('ward-boundaries-layer', null);
          map.setFilter('ward-boundaries-fill', null);
        }
      }
    }

  }, [selectedPoiWard, selectedPoiRoute, selectedPoiType, selectedMapWard, selectedMapRoute, showPOIs, showRoutes, showWards, data, mapLoaded]);

  const wardsOpts = useMemo(() => {
    if (!data) return [];
    return [...data.dictionaries.wards].sort();
  }, [data]);

  const typeOpts = useMemo(() => {
    if (!data) return [];
    return [...data.dictionaries.types].sort();
  }, [data]);

  const poiRouteOpts = useMemo(() => {
    if (!data) return [];
    if (selectedPoiWard === 'all') {
      return [...data.dictionaries.routes].sort();
    }

    // Calculate accurate available POI routes based on selected ward.
    const found = new Set<string>();
    const wardIdx = data.dictionaries.wards.indexOf(selectedPoiWard);
    data.points.forEach(p => {
      if (selectedPoiWard === 'all' || p[2] === wardIdx) {
        found.add(data.dictionaries.routes[p[3]]);
      }
    });
    return Array.from(found).sort();
  }, [data, selectedPoiWard]);

  const mapRouteOpts = useMemo(() => {
    if (!data) return [];
    if (selectedMapWard === 'all') {
      return [...data.dictionaries.routes].sort();
    }
    // Try KML mapping source for actual map bounds
    const mapped = data.wardRoutesMapping[selectedMapWard];
    if (mapped) return [...mapped].sort();
    return [];
  }, [data, selectedMapWard]);



  return (
    <div className="app-container">
      {isLoading && (
        <div className="loader-overlay">
          <div className="spinner"></div>
          <h2>Initializing Command Center...</h2>
        </div>
      )}

      <div className="map-container" ref={mapContainer} />

      {!isLoading && data && (
        <div className="sidebar-panel">
          <div className="sidebar-header">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h1 className="brand-title">
                <Navigation size={20} color="#0ea5e9" />
                Geo Explorer
              </h1>
              <div style={{ padding: '4px 8px', background: 'rgba(14, 165, 233, 0.1)', borderRadius: '6px', fontSize: '10px', fontWeight: '700', color: '#0ea5e9' }}>
                V2.1
              </div>
            </div>
            <p className="header-subtitle">Field Operations Command Center</p>
          </div>

          <div className="sidebar-content">

            <div className="filter-section">
              <div className="section-header">
                <span className="section-icon">📍</span>
                <span className="section-title">POI FILTERS</span>
                <button className="reset-btn" onClick={() => {
                  setSelectedPoiWard('all');
                  setSelectedPoiRoute('all');
                  setSelectedPoiType('all');
                }}>Reset</button>
              </div>

              <div className="filter-grid">
                <div className="form-group">
                  <label className="form-label">WARD</label>
                  <select
                    className="glass-select"
                    value={selectedPoiWard}
                    onChange={(e) => {
                      setSelectedPoiWard(e.target.value);
                      setSelectedPoiRoute('all');
                    }}
                  >
                    <option value="all">All Wards</option>
                    {wardsOpts.map((w: string) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">ROUTE</label>
                  <select
                    className="glass-select"
                    value={selectedPoiRoute}
                    onChange={(e) => setSelectedPoiRoute(e.target.value)}
                  >
                    <option value="all">All Routes</option>
                    {poiRouteOpts.map((r: string) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">PROPERTY TYPE</label>
                <select
                  className="glass-select"
                  value={selectedPoiType}
                  onChange={(e) => setSelectedPoiType(e.target.value)}
                >
                  <option value="all">All Types</option>
                  {typeOpts.map((t: string) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div className="filter-section">
              <div className="section-header">
                <span className="section-icon">🗺️</span>
                <span className="section-title">MAP OVERLAYS</span>
                <button className="reset-btn" onClick={() => {
                  setSelectedMapWard('all');
                  setSelectedMapRoute('all');
                }}>Reset</button>
              </div>

              <div className="filter-grid">
                <div className="form-group">
                  <label className="form-label">WARD</label>
                  <select
                    className="glass-select"
                    value={selectedMapWard}
                    onChange={(e) => {
                      setSelectedMapWard(e.target.value);
                      setSelectedMapRoute('all');
                    }}
                  >
                    <option value="all">All Wards</option>
                    {wardsOpts.map((w: string) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">ROUTE</label>
                  <select
                    className="glass-select"
                    value={selectedMapRoute}
                    onChange={(e) => setSelectedMapRoute(e.target.value)}
                  >
                    <option value="all">All Routes</option>
                    {mapRouteOpts.map((r: string) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="visibility-container">
              <div className="visibility-grid">
                <label className="vis-item">
                  <input type="checkbox" checked={showPOIs} onChange={(e) => setShowPOIs(e.target.checked)} />
                  <span>POIs</span>
                </label>
                <label className="vis-item">
                  <input type="checkbox" checked={showRoutes} onChange={(e) => setShowRoutes(e.target.checked)} />
                  <span>ROUTES</span>
                </label>
                <label className="vis-item">
                  <input type="checkbox" checked={showWards} onChange={(e) => setShowWards(e.target.checked)} />
                  <span>WARDS</span>
                </label>
              </div>
            </div>

            <div style={{ marginTop: '16px' }}>
              <div className="stat-container">
                <div className="stat-card">
                  <div className="stat-value" style={{ fontSize: '18px' }}>{viewStats.visiblePoints.toLocaleString()}</div>
                  <div className="stat-label" style={{ fontSize: '9px' }}>TOTAL</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value" style={{ color: '#16a34a', fontSize: '18px' }}>{(viewStats.visiblePoints - viewStats.blankPoints).toLocaleString()}</div>
                  <div className="stat-label" style={{ fontSize: '9px' }}>ASSIGNED</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value" style={{ color: '#ef4444', fontSize: '18px' }}>{viewStats.blankPoints.toLocaleString()}</div>
                  <div className="stat-label" style={{ fontSize: '9px' }}>BLANK</div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
              <i><MapPin size={10} style={{ display: 'inline', marginRight: '4px' }} /> Hybrid Satellite Mode enabled.</i>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
