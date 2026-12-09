# Natural Earth (dominio público) -> geo.js: contornos simplificados y proyectados al plano del mapa (1920x1080).
# Uso: python3 tools/geo.py <carpeta con ne_50m_admin_0_countries.geojson, ne_10m_admin_1_states_provinces.geojson>
import json, math, sys, os
from shapely.geometry import shape, box, mapping
SRC = sys.argv[1]; HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LON0, LAT0, K = -102.0, 23.6, 46.0            # centro y escala (px por grado)
C = math.cos(math.radians(24))
def P(lon, lat): return [round(960 + (lon - LON0) * K * C, 1), round(540 - (lat - LAT0) * K, 1)]
VIEW = box(-130, 5, -72, 42)
def rings(geom, tol):
    g = geom.intersection(VIEW).simplify(tol, preserve_topology=True)
    polys = [g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))
    out = []
    for p in polys:
        if p.geom_type != 'Polygon' or p.area < .02: continue
        out.append([P(x, y) for x, y in p.exterior.coords])
    return out
a0 = json.load(open(os.path.join(SRC, 'adm0.geojson')))['features']
a1 = json.load(open(os.path.join(SRC, 'adm1.geojson')))['features']
G = {'proj': {'lon0': LON0, 'lat0': LAT0, 'k': K, 'c': C}, 'mexico': [], 'neighbors': [], 'chihuahua': []}
for f in a0:
    iso = f['properties']['ADM0_A3']; g = shape(f['geometry'])
    if not g.intersects(VIEW): continue
    if iso == 'MEX': G['mexico'] += rings(g, .04)
    else: G['neighbors'] += rings(g, .06)
for f in a1:
    if f['properties'].get('adm0_a3') == 'MEX' and f['properties'].get('name') == 'Chihuahua':
        G['chihuahua'] = rings(shape(f['geometry']), .02)
open(os.path.join(HERE, 'geo.js'), 'w').write('// Natural Earth 1:50m / 1:10m (dominio público), proyectado por tools/geo.py\nconst GEO = ' + json.dumps(G) + ';\n')
print({k: (len(v), sum(map(len, v))) for k, v in G.items() if k != 'proj'})
print('chihuahua city', P(-106.09, 28.635), 'creel', P(-107.63, 27.75), 'guachochi', P(-107.07, 26.82), 'urique', P(-107.91, 27.22))
