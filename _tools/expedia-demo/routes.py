"""Rebuild the map with python3 routes.py /path/to/geodata.
Inputs from OurAirports (airports.csv) and GeoNames (cities500.zip).
The itinerary index below was transcribed from the completed reservations
in the private PDF, with pre-Dec 2023 bookings and January 2024 flights
filled in from Expedia confirmations. Only months and place codes survive.
"""
import csv
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

# One line per itinerary. Each space-separated air code is a successive
# airport on the ticket.
# + stays, - rental locations, * activities, ! rental return in a second city.
records = """
2112 -Inglewood
2208 -Santa_Barbara
2305 -Goleta
2305 -Santa_Barbara
2306 -Santa_Barbara !LAX
2312 -PHL
2401 PHL ATL EZE
2401 AEP FTE
2401 SCL MIA EWR
2403 -PHL
2405 -EWR
2405 -PHL
2406 -EWR
2407 -EWR
2408 -EWR
2408 -EWR
2408 +PHL
2408 -PHL
2411 -PHL
2411 +Shelburne
2412 -PHL
2501 PHL LAX PHL -LAX
2502 +Washington
2503 +Washington
2503 +Staunton
2503 -PHL
2503 +Portland
2505 -PHL
2505 +Columbus
2505 +Syracuse
2507 -PHL
2507 +Wilson
2507 +Roanoke
2507 +Washington
2508 PHL ATL PHL +Alpharetta -ATL
2509 *Charleston
2510 -PHL
2511 PHL MCO MSY FLL PHL +Slidell -MSY
2512 PHL PHX PHL
2512 +Medford
2602 BOS ORD BOS +ORD -ORD
2604 +Montreal -BOS
2605 -BOS
2605 +Bar_Harbor
2605 BOS SFO BOS
2607 BOS AUS BOS +AUS -AUS
2607 +Cleburne
2607 -BOS
2608 +Bethlehem
2608 -BOS
2608 BOS MDW RNO SAN BOS
2609 BOS DEN ORD BOS +DEN -DEN
2609 +Gillette
2609 +Keystone
2609 +Gering
2610 BOS MSP BWI BOS -MSP
2610 BOS YYZ LAX
2611 BOS BNA BOS +BNA -BNA
2611 +Little_Rock
2611 +Independence
2611 +St._Louis
"""
# The return from Atlanta was in September. Use the later Toronto ticket,
# not the superseded YYZ-BOS leg. No line between El Calafate and Santiago.
airports = {
    'PHL':'Philadelphia','ATL':'Atlanta','EZE':'Buenos Aires','AEP':'Buenos Aires',
    'FTE':'El Calafate','SCL':'Santiago','MIA':'Miami','EWR':'Newark','LAX':'Los Angeles',
    'MCO':'Orlando','MSY':'New Orleans','FLL':'Fort Lauderdale','PHX':'Phoenix',
    'BOS':'Boston','ORD':'Chicago','SFO':'San Francisco','AUS':'Austin','MDW':'Chicago',
    'RNO':'Reno','SAN':'San Diego','DEN':'Denver','MSP':'Minneapolis','BWI':'Baltimore',
    'YYZ':'Toronto','BNA':'Nashville'
}
cities = """Inglewood CA
Santa Barbara CA
Goleta CA
Shelburne VT
Washington DC
Staunton VA
Portland ME
Columbus OH
Syracuse NY
Wilson NC
Roanoke VA
Alpharetta GA
Charleston SC
Slidell LA
Medford MA
Montreal 10
Bar Harbor ME
Cleburne TX
Bethlehem NH
Gillette WY
Gering NE
Little Rock AR
Independence MO
St. Louis MO""".splitlines()

def places(folder):
    # Keystone, SD is smaller than the cities500 cutoff, GeoNames 5766211.
    points = {'Keystone': [-103.42,43.90,'Keystone']}
    with (folder / 'airports.csv').open() as f:
        for row in csv.DictReader(f):
            key = row['iata_code']
            if key in airports and row['type'] in ('large_airport','medium_airport'):
                assert key not in points
                points[key] = [round(float(row['longitude_deg']),3),round(float(row['latitude_deg']),3),airports[key]]
    with ZipFile(folder / 'cities500.zip') as z:
        for r in csv.reader(io.TextIOWrapper(z.open('cities500.txt')), delimiter='\t', quoting=csv.QUOTE_NONE):
            if r[8] in ('US','CA') and r[2]+' '+r[10] in cities:
                points[r[2].replace(' ','_')] = [round(float(r[5]),2), round(float(r[4]),2), r[1]]
    return points

if __name__ == '__main__':
    points = places(Path(sys.argv[1]))
    trips = []
    for line in records.strip().splitlines():
        month,*items = line.split()
        flights, ground = [], []
        for item in items:
            assert item.lstrip('+-!*') in points, item
            (flights if item in airports else ground).append(item)
        trips.append([month,flights,ground])
    assert len(trips) == 61
    assert set(points) == {i.lstrip('+-!*') for _,f,g in trips for i in f+g}
    print(len(trips),'itineraries,',sum(max(0,len(f)-1) for _,f,_ in trips),'legs,',len(points),'points')
    out = Path(__file__).resolve().parents[2]/'assets/data/expedia/routes.json'
    out.write_text(json.dumps(dict(points=points,trips=trips),ensure_ascii=False,separators=(',',':'))+'\n')
