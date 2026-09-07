import urllib.request
import urllib.parse
import json
import os

query = """
[out:json][timeout:90];
area["ISO3166-1"="HU"][admin_level=2]->.hungary;
(
  node["place"~"city|town|village|hamlet"](area.hungary);
);
out body;
"""

url = "https://overpass-api.de/api/interpreter"
data = urllib.parse.urlencode({'data': query}).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'User-Agent': 'ILOLITSettlementFetcher/1.0'})

print("Fetching Hungarian settlements from Overpass API...")
try:
    with urllib.request.urlopen(req, timeout=90) as resp:
        res = json.loads(resp.read().decode('utf-8'))
        elements = res.get('elements', [])
        print(f"Total elements fetched: {len(elements)}")
        
        settlements = {}
        for el in elements:
            tags = el.get('tags', {})
            name = tags.get('name') or tags.get('name:hu')
            if not name:
                continue
            lat = round(el.get('lat', 0), 4)
            lng = round(el.get('lon', 0), 4)
            place = tags.get('place')
            county = tags.get('is_in:county') or tags.get('county') or ''
            
            # Avoid duplicates if city already exists (keep city/town over hamlet)
            if name not in settlements or place in ['city', 'town']:
                settlements[name] = {
                    'lat': lat,
                    'lng': lng,
                    'type': place,
                    'county': county
                }
        
        print(f"Unique named settlements: {len(settlements)}")
        
        # Save to JSON file
        out_path = os.path.join(os.path.dirname(__file__), 'hu_all_settlements.json')
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(settlements, f, ensure_ascii=False, indent=2)
        print(f"Saved to {out_path}")

except Exception as e:
    print("Error:", e)
