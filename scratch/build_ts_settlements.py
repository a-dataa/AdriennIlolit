import json
import os

input_path = os.path.join(os.path.dirname(__file__), 'hu_all_settlements.json')
output_path = r'c:\Users\adrie\Downloads\Marketplace-Assets\Marketplace-Assets\artifacts\loloit\src\data\allHungarianSettlements.ts'

with open(input_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

print(f"Loaded {len(data)} settlements from JSON.")

# Clean and format data
ts_entries = []
sorted_keys = sorted(data.keys())

for key in sorted_keys:
    item = data[key]
    lat = item['lat']
    lng = item['lng']
    county = item.get('county', '')
    # Escape quotes in key or county if any
    safe_key = key.replace('"', '\\"')
    safe_county = county.replace('"', '\\"')
    ts_entries.append(f'  "{safe_key}": {{ lat: {lat}, lng: {lng}{f', county: "{safe_county}"' if safe_county else ""} }}')

ts_code = f"""/**
 * Complete Database of all Hungarian Settlements (~4,500+ cities, towns, villages)
 * Auto-generated from OpenStreetMap / Overpass API
 */

export interface SettlementCoords {{
  lat: number;
  lng: number;
  county?: string;
}}

export const ALL_HUNGARIAN_SETTLEMENTS: Record<string, SettlementCoords> = {{
{',\n'.join(ts_entries)}
}};

export const HUNGARIAN_SETTLEMENT_NAMES: string[] = Object.keys(ALL_HUNGARIAN_SETTLEMENTS);
"""

with open(output_path, 'w', encoding='utf-8') as f:
    f.write(ts_code)

print(f"Successfully generated {output_path} with {len(data)} settlements.")
