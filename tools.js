// === DATA LAYER (per-server: loadData + dataBlock) ===================
const DATA = {"metro": "Austin, TX metro (Travis, Williamson and Hays counties)", "refreshed": "2026-12-28", "source": "OpenStreetMap Overpass API", "businesses": [{"id": "biz-001", "name": "Apple Fence Company", "trade": "carpentry", "phone": "+1-512-680-2742", "website": "https://applefenceaustin.com/", "opening_hours": "Mo-Sa 08:00-17:00", "address": "3605 County Road 279, Leander, 78641", "lat": 30.6145381, "lon": -97.9000682, "osm_id": "node/5408322329"}, {"id": "biz-002", "name": "Artisan's Cabinetry and Woodworks", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "2200 South Church Street, Georgetown, 78626", "lat": 30.6251665, "lon": -97.6736473, "osm_id": "node/11877778047"}, {"id": "biz-003", "name": "Barton Creek Deck Builders", "trade": "carpentry", "phone": "+1-512-593-8340", "website": "https://bartoncreekdeckbuilders.com/", "opening_hours": "Mo-Fr 07:00-21:00; Sa,Su 07:00-18:00", "address": "8701 Bee Caves Road, Austin, 78746", "lat": 30.3154273, "lon": -97.8595442, "osm_id": "node/14473123119"}, {"id": "biz-004", "name": "Georgetown Woodwork", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "500 Wildflower Lane, Georgetown, 78626", "lat": 30.6546421, "lon": -97.6536957, "osm_id": "node/12248521537"}, {"id": "biz-005", "name": "Kent Moore Cabinets", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "203 Wildwood Drive, Georgetown, 78633", "lat": 30.6835221, "lon": -97.722223, "osm_id": "node/12645774562"}, {"id": "biz-006", "name": "Northwest Fence & Iron", "trade": "carpentry", "phone": "+1-512-219-5901", "website": "https://www.nwiron.com/", "opening_hours": "Mo-Fr 07:30-18:00", "address": "12306 Technology Boulevard, Austin, 78727", "lat": 30.4359491, "lon": -97.7599346, "osm_id": "node/2521325763"}, {"id": "biz-007", "name": "Perfectly Imperfect Carpentry", "trade": "carpentry", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5611078, "lon": -97.8442716, "osm_id": "node/9702652757"}, {"id": "biz-008", "name": "Premium Cabinets", "trade": "carpentry", "phone": "+1-512-222-8060", "website": "https://premiumcabinets.com/austin/", "opening_hours": "Mo-Fr 09:00-17:00; Sa 09:30-12:00", "address": "2335 Kramer Lane, Austin, 78758", "lat": 30.3913071, "lon": -97.7147107, "osm_id": "node/5159265314"}, {"id": "biz-009", "name": "Viking Fence", "trade": "carpentry", "phone": "+1-512-837-6411", "website": "https://www.vikingfence.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "9602 Gray Boulevard, Austin, 78758", "lat": 30.3749704, "lon": -97.7153573, "osm_id": "node/5159530593"}, {"id": "biz-010", "name": "Waterloo Manufacturing", "trade": "carpentry", "phone": "+1-512-219-1935", "website": null, "opening_hours": null, "address": "606 North Bell Boulevard, Cedar Park, 78613-2277", "lat": 30.5168998, "lon": -97.8268604, "osm_id": "way/29169789"}, {"id": "biz-011", "name": "Allied Electric Services", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "4355 East University Avenue, Georgetown, 78626", "lat": 30.6444068, "lon": -97.6203756, "osm_id": "node/12228676665"}, {"id": "biz-012", "name": "Beckett Electrical Services", "trade": "electrical", "phone": "+1-512-346-7462", "website": "https://www.beckettelectrical.com/", "opening_hours": null, "address": "10621 Metric Boulevard, Austin, 78758", "lat": 30.3856407, "lon": -97.7117118, "osm_id": "node/8340477441"}, {"id": "biz-013", "name": "Capstar Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "3871 Berry Lane, Georgetown, 78626", "lat": 30.6438544, "lon": -97.6276176, "osm_id": "node/12228722622"}, {"id": "biz-014", "name": "Crawford Electric Supply", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "6517 Burleson Road, Austin, 78744", "lat": 30.202989, "lon": -97.713523, "osm_id": "way/383889331"}, {"id": "biz-015", "name": "Energy Matters", "trade": "electrical", "phone": "+1-512-339-3012", "website": "https://energymatterstx.com", "opening_hours": "Mo-Fr 08:00-17:00; Sa off; Su off", "address": "10400 Springdale Road, Austin, 78754", "lat": 30.3454709, "lon": -97.6468908, "osm_id": "way/1144915483"}, {"id": "biz-016", "name": "HD Electric", "trade": "electrical", "phone": "+1-512-689-8755", "website": "http://hdelectricaustin.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5618567, "lon": -97.8429863, "osm_id": "node/9702652742"}, {"id": "biz-017", "name": "IES Residential", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "10960 East Crystal Falls Parkway, Leander, 78641", "lat": 30.5679667, "lon": -97.805949, "osm_id": "node/10127730828"}, {"id": "biz-018", "name": "McClendon Electrical Services, Inc.", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "1204 Leander Drive, Leander, 78641", "lat": 30.5641339, "lon": -97.8415569, "osm_id": "way/1055940806"}, {"id": "biz-019", "name": "Norrell Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "40203 Industrial Park Circle, Georgetown, 78626", "lat": 30.6755542, "lon": -97.6622635, "osm_id": "node/12327379145"}, {"id": "biz-020", "name": "San Gabriel Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5612411, "lon": -97.8438287, "osm_id": "node/9702652750"}, {"id": "biz-021", "name": "Skilliez Electric", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "915 Madrone Drive, Georgetown, 78628", "lat": 30.6921851, "lon": -97.7050459, "osm_id": "node/13179339467"}, {"id": "biz-022", "name": "Smart Charge America", "trade": "electrical", "phone": "+1-512-900-1858", "website": "https://smartchargeamerica.com/", "opening_hours": "Mo-Fr 06:00-21:00", "address": "2016 Centimeter Circle, Austin, 78758", "lat": 30.3815732, "lon": -97.7133544, "osm_id": "node/8343862389"}, {"id": "biz-023", "name": "Ted Breihan Electric Co", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "118 South Edward Gary Street, San Marcos, 78666", "lat": 29.8810408, "lon": -97.9390846, "osm_id": "way/1064560142"}, {"id": "biz-024", "name": "Texas Electric Cooperatives", "trade": "electrical", "phone": null, "website": null, "opening_hours": null, "address": "100 Cooperative Way, Georgetown, 78626", "lat": 30.6105453, "lon": -97.681243, "osm_id": "node/11803433341"}, {"id": "biz-025", "name": "TruTec Electric", "trade": "electrical", "phone": "+1-512-645-0679", "website": "https://trutecelectric.com/", "opening_hours": "24/7", "address": "2505 East 6th Street, Austin, 78702", "lat": 30.2585463, "lon": -97.7140865, "osm_id": "node/11064298355"}, {"id": "biz-026", "name": "42 Mechanical", "trade": "hvac", "phone": "+1-512-375-0942", "website": "https://www.42mech.com/", "opening_hours": "Mo-Sa 08:00-18:00", "address": "2121 Lohmans Crossing Rd, Austin, 78734", "lat": 30.3477685, "lon": -97.9770656, "osm_id": "node/11648216426"}, {"id": "biz-027", "name": "Austin Air Conditioning & Repair", "trade": "hvac", "phone": "+1-512-271-2172", "website": "https://acrepairaustin.org/", "opening_hours": null, "address": "1505 West 6th Street, Austin, 78703", "lat": 30.2743059, "lon": -97.7617699, "osm_id": "node/3857696302"}, {"id": "biz-028", "name": "Austin Air Duct Cleaning", "trade": "hvac", "phone": "+1-512-354-2780", "website": "https://austinductcleaning.us/", "opening_hours": "24/7", "address": "507 Sabine Street, Austin, 78701", "lat": 30.2654749, "lon": -97.7361218, "osm_id": "node/5083460300"}, {"id": "biz-029", "name": "Christianson Air Conditioning and Plumbing", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1950 Louis Henna Boulevard, Round Rock, 78664", "lat": 30.4884465, "lon": -97.6447585, "osm_id": "way/383004010"}, {"id": "biz-030", "name": "Comfy Air AC and Furnace Repair", "trade": "hvac", "phone": "+1-512-883-2626", "website": "https://www.comfyairtx.com/", "opening_hours": "Mo-Sa 07:00-19:00", "address": "5040 TX-123 Bldg 200, San Marcos, 78666", "lat": 29.8049547, "lon": -97.9457086, "osm_id": "node/13370133218"}, {"id": "biz-031", "name": "Cool Atmosphere Heating And Air", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5611376, "lon": -97.8441619, "osm_id": "node/9702652756"}, {"id": "biz-032", "name": "DA Warden Company", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "271 Texas Avenue, Round Rock, 78664", "lat": 30.52941, "lon": -97.6850295, "osm_id": "way/382115228"}, {"id": "biz-033", "name": "Efficent AC, Electric & Plumbing", "trade": "hvac", "phone": "+1-512-501-2275", "website": "https://efficienttexas.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "10315 Metropolitan Drive, Austin, 78758", "lat": 30.3839041, "lon": -97.7170192, "osm_id": "node/6348097587"}, {"id": "biz-034", "name": "Elite Heating and Air Conditioning", "trade": "hvac", "phone": "+1-512-637-4237", "website": "https://eliteaustinac.com/", "opening_hours": "24/7", "address": "8910 Research Boulevard, Austin, 78758", "lat": 30.369025, "lon": -97.7222736, "osm_id": "node/5706313100"}, {"id": "biz-035", "name": "Express HVAC Service", "trade": "hvac", "phone": "+1-512-819-6805", "website": "https://www.expresshvacservice.com/", "opening_hours": null, "address": "40112 Industrial Park Circle, Georgetown, 78626", "lat": 30.674198, "lon": -97.6613641, "osm_id": "node/4066724168"}, {"id": "biz-036", "name": "Fixorvo AC Repair", "trade": "hvac", "phone": "+1-512-598-6577", "website": "https://austinairconditioner.org", "opening_hours": "Mo-Fr 09:00-17:00; Sa 10:00-14:00", "address": "744 West William Cannon Drive, Austin, 78745", "lat": 30.1983775, "lon": -97.7892228, "osm_id": "node/8930418911"}, {"id": "biz-037", "name": "Goettl Air Conditioning and Plumbing - Austin TX", "trade": "hvac", "phone": "+1-512-991-2882;+1-737-265-2468", "website": "https://www.goettl.com/location/austin-texas/", "opening_hours": "24/7", "address": "3600 Silver Dollar Circle, Austin, 78744", "lat": 30.2066086, "lon": -97.7113394, "osm_id": "node/12012303575"}, {"id": "biz-038", "name": "Impact RV Repair", "trade": "hvac", "phone": "+1-512-200-4011", "website": "https://impactrvrepair.com", "opening_hours": "Mo-Fr 09:00-17:00", "address": "292 West Branch Road, Kyle, 78640", "lat": 30.0031079, "lon": -97.9035829, "osm_id": "way/1363598623"}, {"id": "biz-039", "name": "Intelligent Air Services", "trade": "hvac", "phone": "+1-512-323-2500", "website": "https://www.iairservices.com/", "opening_hours": null, "address": "5602 Clay Avenue, Austin, 78756", "lat": 30.3303104, "lon": -97.738406, "osm_id": "node/4073455241"}, {"id": "biz-040", "name": "Johnstone Supply", "trade": "hvac", "phone": "+1-512-834-0346", "website": "https://www.johnstonesupply.com/store55?", "opening_hours": null, "address": "10620 Metric Boulevard, Austin, 78758", "lat": 30.386382, "lon": -97.7123269, "osm_id": "node/6348097608"}, {"id": "biz-041", "name": "Lawhon Heating and Air", "trade": "hvac", "phone": "+1-512-863-8971", "website": "https://www.lawhonhvac.com/", "opening_hours": "Mo-Fr 08:00-18:00", "address": "1500 Lawhon Lane, Georgetown, 78626", "lat": 30.6204604, "lon": -97.6222099, "osm_id": "node/11557076417"}, {"id": "biz-042", "name": "MORSCO HVAC Supply", "trade": "hvac", "phone": "+1-512-302-3575", "website": "https://www.morscohvacsupply.com/", "opening_hours": "Mo-Fr 07:00-17:00", "address": "10508 Metric Boulevard, Austin, 78758", "lat": 30.3835596, "lon": -97.711802, "osm_id": "node/6348097601"}, {"id": "biz-043", "name": "One Hour Heating & Air Conditioning", "trade": "hvac", "phone": "+1-512-853-9200", "website": "https://www.onehourheatandair.com/west-austin/", "opening_hours": null, "address": "5900 Balcones Drive, Austin, 78731", "lat": 30.3415033, "lon": -97.7549289, "osm_id": "node/11387618763"}, {"id": "biz-044", "name": "Prodigy Heating & Air", "trade": "hvac", "phone": "+1-512-778-5247", "website": "https://prodigyacservice.com", "opening_hours": "Mo-Fr 08:00-17:00; Sa \"by appointment\"", "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5613001, "lon": -97.8436464, "osm_id": "node/9702652747"}, {"id": "biz-045", "name": "Robert Madden Industries", "trade": "hvac", "phone": "+1-512-837-8521", "website": "https://www.rmadden.com/", "opening_hours": null, "address": "1100 Kramer Lane, Austin, 78758", "lat": 30.382228, "lon": -97.6916263, "osm_id": "node/8336472171"}, {"id": "biz-046", "name": "Roger Stuth Air Conditioning", "trade": "hvac", "phone": null, "website": null, "opening_hours": null, "address": "1608 Williams Drive, Georgetown, 78628", "lat": 30.6553298, "lon": -97.6852018, "osm_id": "node/12735311673"}, {"id": "biz-047", "name": "Smart Air Service Co.", "trade": "hvac", "phone": "+1-512-600-4311", "website": "https://smartairaustin.com/", "opening_hours": "Mo-Su 09:00-21:00", "address": "3903 Warehouse Row, Austin, 78704", "lat": 30.223233, "lon": -97.7562122, "osm_id": "node/5159334121"}, {"id": "biz-048", "name": "Stryker Heating & Cooling", "trade": "hvac", "phone": "+1-512-528-5091", "website": "https://strykertexas.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5616098, "lon": -97.8437661, "osm_id": "node/9702652749"}, {"id": "biz-049", "name": "TemperaturePro", "trade": "hvac", "phone": "+1-512-222-5375", "website": "https://temperaturepro.com", "opening_hours": null, "address": "304 Hazelwood Street, Leander, 78641", "lat": 30.5705204, "lon": -97.8453572, "osm_id": "node/9702652933"}, {"id": "biz-050", "name": "Benjamin Moore Paints", "trade": "painting", "phone": null, "website": null, "opening_hours": null, "address": null, "lat": 30.2359675, "lon": -97.8759917, "osm_id": "node/2512416214"}, {"id": "biz-051", "name": "Coburn & Company", "trade": "painting", "phone": "+1-512-836-6552", "website": "https://coburnandco.com/", "opening_hours": "Mo-Fr 08:00-17:00", "address": "11705 North Lamar Boulevard, Austin, 78753", "lat": 30.3865737, "lon": -97.6833895, "osm_id": "node/8622375859"}, {"id": "biz-052", "name": "TruCoat Painters", "trade": "painting", "phone": "+1-512-813-0708", "website": "https://trucoatpainters.com", "opening_hours": "Mo-Sa 00:00-24:00", "address": "1100 Meriden Lane, Austin, 78703", "lat": 30.2844494, "lon": -97.7688491, "osm_id": "node/13155649244"}, {"id": "biz-053", "name": "A Plus Water Conditioning", "trade": "plumbing", "phone": "+1-512-869-2016", "website": null, "opening_hours": null, "address": "2803 Williams Drive, Georgetown, 78628", "lat": 30.6612138, "lon": -97.6900061, "osm_id": "node/11335090841"}, {"id": "biz-054", "name": "Aqua Systems", "trade": "plumbing", "phone": null, "website": "https://ilovemywater.com", "opening_hours": null, "address": "1309 Leander Dr, Leander, 78641", "lat": 30.5612925, "lon": -97.8447886, "osm_id": "node/9702652758"}, {"id": "biz-055", "name": "ARS / Rescue Rooter Austin", "trade": "plumbing", "phone": "+1-512-345-4050", "website": "https://www.ars.com/austin", "opening_hours": "24/7", "address": "2306 West Howard Lane, Austin, 78728", "lat": 30.4359855, "lon": -97.6876745, "osm_id": "node/8317057540"}, {"id": "biz-056", "name": "Benjamin Franklin Plumbing", "trade": "plumbing", "phone": "+1-512-648-4208", "website": "https://www.benjaminfranklinplumbing.com", "opening_hours": null, "address": "2000 Windy Terrace, Cedar Park, 78613", "lat": 30.46196, "lon": -97.8331745, "osm_id": "node/12978477051"}, {"id": "biz-057", "name": "Brittain Plumber", "trade": "plumbing", "phone": "+1 512 869 1331", "website": "local.kohler.com", "opening_hours": "Mo-Fr 08:00-17:00", "address": "104 Country Road, Georgetown, 78628", "lat": 30.6764694, "lon": -97.7076585, "osm_id": "way/864868978"}, {"id": "biz-058", "name": "Christianson Plumbing", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": null, "lat": 30.489157, "lon": -97.6454265, "osm_id": "way/383003639"}, {"id": "biz-059", "name": "Economy Plumbing Services, LLC", "trade": "plumbing", "phone": "+1-512-580-7829", "website": "https://www.plumbersthatcare.com/", "opening_hours": "Mo-Fr 07:30-17:00", "address": "701 Tillery Street, Austin, 78702", "lat": 30.2605082, "lon": -97.7042739, "osm_id": "node/13167390159"}, {"id": "biz-060", "name": "Empower Plumbing Services, LLC.", "trade": "plumbing", "phone": "+15128400550", "website": null, "opening_hours": null, "address": "1700 Bryant Drive, Round Rock, 78664", "lat": 30.4926437, "lon": -97.6473404, "osm_id": "node/9727815951"}, {"id": "biz-061", "name": "Excalibur Plumbing", "trade": "plumbing", "phone": "+1-512-259-7222", "website": null, "opening_hours": null, "address": "11880 West Hero Way, Leander, 78641", "lat": 30.578825, "lon": -97.8696603, "osm_id": "node/9694255232"}, {"id": "biz-062", "name": "Excel Construction Services LLC", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "1202 Leander Drive, Leander, 78641", "lat": 30.5646485, "lon": -97.8421565, "osm_id": "way/382149924"}, {"id": "biz-063", "name": "Ferguson Plumbing Supply", "trade": "plumbing", "phone": "+1-512-837-2290", "website": "https://www.ferguson.com/branch/metropolitan-dr-austin-tx-plumbing", "opening_hours": "Mo-Fr 07:00-16:30", "address": "10500 Metropolitan Drive, Austin, 78758", "lat": 30.3860291, "lon": -97.7174745, "osm_id": "node/8343752449"}, {"id": "biz-064", "name": "Ferguson Waterworks", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "200 Park Central Boulevard, Georgetown, 78626", "lat": 30.5836182, "lon": -97.6774889, "osm_id": "node/11753431527"}, {"id": "biz-065", "name": "Garrison Plumbing Company", "trade": "plumbing", "phone": "+1-512-295-0825", "website": "https://garrisonplumber.com/", "opening_hours": "Mo-Fr 08:00-17:00, Sa-Su closed", "address": "100 Precision Dr #305, Buda, 78610", "lat": 30.0698724, "lon": -97.8454561, "osm_id": "node/13860135351"}, {"id": "biz-066", "name": "Just Us Plubing", "trade": "plumbing", "phone": null, "website": null, "opening_hours": null, "address": "1700 Bryant Drive, Round Rock, 78664", "lat": 30.4923118, "lon": -97.6471972, "osm_id": "node/9727815948"}, {"id": "biz-067", "name": "Lantz Home Services", "trade": "plumbing", "phone": "+15127101032", "website": "https://www.lantzhomeservices.com/", "opening_hours": "24/7", "address": "1114 STE 200 West 5th Street, 78703", "lat": 30.2716044, "lon": -97.7575693, "osm_id": "node/14077949201"}, {"id": "biz-068", "name": "McDowd Plumbing", "trade": "plumbing", "phone": "+1-737-419-6916", "website": "https://www.mcdowdplumbing.com/", "opening_hours": "Mo-Sa 07:00-18:00", "address": "1405 Beckett Street, Austin, 78757", "lat": 30.3555958, "lon": -97.7185373, "osm_id": "node/13511809203"}, {"id": "biz-069", "name": "Moore Supply Co.", "trade": "plumbing", "phone": "+1-512-454-4616", "website": "https://mooresupply.com/", "opening_hours": "Mo-Fr 06:00-17:00", "address": "10519 Boyer Boulevard, Austin, 78758", "lat": 30.3828949, "lon": -97.711594, "osm_id": "node/8343614352"}, {"id": "biz-070", "name": "Pro-Tec Septic", "trade": "plumbing", "phone": "+15126144444", "website": "https://protecseptic.com/", "opening_hours": null, "address": "151 Hillvue Road, Georgetown, 78626", "lat": 30.6038763, "lon": -97.6610589, "osm_id": "node/11752836368"}, {"id": "biz-071", "name": "Rainstone Water Heaters", "trade": "plumbing", "phone": "+1 512-881-9603", "website": "https://plumbingpremier.com/texas/round-rock/", "opening_hours": null, "address": "400 West Main Street, Round Rock, 78664", "lat": 30.5078223, "lon": -97.6823724, "osm_id": "node/14235816344"}, {"id": "biz-072", "name": "Reliant Plumbing", "trade": "plumbing", "phone": null, "website": "https://www.reliantplumbing.com/", "opening_hours": null, "address": "2306 Ranch Road 620, 78734", "lat": 30.3864784, "lon": -97.9432506, "osm_id": "way/323729935"}, {"id": "biz-073", "name": "ROD Plumbing Inc", "trade": "plumbing", "phone": "+1 512-838-1182", "website": "https://www.rodplumbingtexas.com", "opening_hours": "Mo-Fr 08:00-17:00", "address": "1 Chisholm Trail Road, Round Rock, 78681", "lat": 30.5139728, "lon": -97.6882563, "osm_id": "node/12804126043"}, {"id": "biz-074", "name": "Roger's Plumbing", "trade": "plumbing", "phone": "+1-512-259-5754", "website": null, "opening_hours": null, "address": "7696 183A Toll Road, Leander, 78641", "lat": 30.5671029, "lon": -97.8229248, "osm_id": "node/9987387779"}, {"id": "biz-075", "name": "1st Choice Roofing and Construction", "trade": "roofing", "phone": "+1-512-563-6575", "website": "https://1choiceroof.com/", "opening_hours": "Mo-Fr 09:00-17:00", "address": "104 Madison Oaks Avenue, Georgetown, 78626", "lat": 30.6162933, "lon": -97.6808246, "osm_id": "node/8594042777"}, {"id": "biz-076", "name": "A&W Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "3875 East University Avenue, Georgetown, 78626", "lat": 30.6452238, "lon": -97.6282501, "osm_id": "node/12228722624"}, {"id": "biz-077", "name": "Action Roofing & Construction Inc.", "trade": "roofing", "phone": "+1-512-844-1802", "website": "https://actionroofingaustin.com", "opening_hours": "Mo-Fr 08:00-18:00; Sa 08:00-14:00", "address": "7200 Ranch Road 2243, Georgetown, 78628", "lat": 30.5961502, "lon": -97.8017383, "osm_id": "node/10923574868"}, {"id": "biz-078", "name": "All Star Roofing", "trade": "roofing", "phone": "+1-512-477-7827", "website": "https://www.allstarroofingtexas.com/", "opening_hours": null, "address": "304 Baylor Street, Austin, 78701", "lat": 30.2700049, "lon": -97.7565378, "osm_id": "node/2513069333"}, {"id": "biz-079", "name": "Alta Roofing, LLC", "trade": "roofing", "phone": "+1-737-260-7765", "website": "https://www.altaroofingpros.com", "opening_hours": "Mo-Fr 09:00-17:00", "address": "6517 Cascada Drive, Austin, 78750", "lat": 30.3769343, "lon": -97.7904401, "osm_id": "node/14191569026"}, {"id": "biz-080", "name": "AMP Roofing & Exteriors", "trade": "roofing", "phone": "+1-512-675-3323", "website": "https://amproofing.com", "opening_hours": "Mo-Sa 08:00-18:00", "address": "15808 Ranch Road 620 N, Austin, 78717", "lat": 30.4877294, "lon": -97.7313657, "osm_id": "node/13328741105"}, {"id": "biz-081", "name": "Ark Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "3555 TX 29, Georgetown, 78626", "lat": 30.6309405, "lon": -97.7485189, "osm_id": "node/12183003914"}, {"id": "biz-082", "name": "Austin Roofing and Sheet Metal", "trade": "roofing", "phone": "+1-512-676-5838", "website": "https://www.austinroofingandsheetmetal.com", "opening_hours": "Mo-Fr 07:00-17:00", "address": "395 Co Rd 202, #1A, Kyle, 78640", "lat": 29.9457488, "lon": -97.8239529, "osm_id": "node/13604593773"}, {"id": "biz-083", "name": "Bluebonnet Roofers", "trade": "roofing", "phone": "+1-512-399-0905", "website": "https://austin.bluebonnetroofers.com/locations/austin-tx-78746/", "opening_hours": "24/7", "address": "3600 Bee Caves Road, Austin, 78746", "lat": 30.278477, "lon": -97.8053008, "osm_id": "node/5376076429"}, {"id": "biz-084", "name": "Crewlyn Contracting LLC", "trade": "roofing", "phone": "+1-512-690-0135", "website": "https://crewlyn.com/", "opening_hours": "Mo-Fr 08:00-17:00 || Sa,Su closed", "address": "1320 Arrow Point Dr, Ste 501, Cedar Park, 78613", "lat": 30.535474, "lon": -97.8012843, "osm_id": "node/10637277628"}, {"id": "biz-085", "name": "Duration Roofing & Construction LLC", "trade": "roofing", "phone": "+1-512-643-5255", "website": "https://duration-roofing.com", "opening_hours": "Mo-Fr 08:00-19:00; Sa 09:00-16:00", "address": "2961 Greatwood Trail, Leander, 78641", "lat": 30.6065164, "lon": -97.9080879, "osm_id": "node/10818838116"}, {"id": "biz-086", "name": "Friendly Restoration Services", "trade": "roofing", "phone": "+1-888-552-0011", "website": "https://www.friendlyrestorationservice.com/", "opening_hours": "Mo-Fr 07:00-17:00; Sa 07:00-12:00", "address": "104 Madison Oaks Avenue, Georgetown, 78626", "lat": 30.616308, "lon": -97.6807664, "osm_id": "node/8594042779"}, {"id": "biz-087", "name": "Integro Construction Services", "trade": "roofing", "phone": "+1-512-987-1273", "website": "https://integrocs.com/", "opening_hours": null, "address": "1108 Williams Drive, Georgetown, 78628", "lat": 30.6507725, "lon": -97.6814195, "osm_id": "node/13320067757"}, {"id": "biz-088", "name": "JC Roof Construction LLC", "trade": "roofing", "phone": "+1-512-833-9353", "website": "http://jcroofconstruction.com", "opening_hours": null, "address": "9705 Burnet Rd #608, Austin, 78758", "lat": 30.3802449, "lon": -97.7233374, "osm_id": "node/4615938063"}, {"id": "biz-089", "name": "JP Exteriors", "trade": "roofing", "phone": "+1-737-201-0992", "website": "https://jpexteriorstx.com/", "opening_hours": "Mo-Su 00:00-12:00", "address": "8906 Wall St, #201, Austin, 78754", "lat": 30.3420674, "lon": -97.6714524, "osm_id": "node/14511522367"}, {"id": "biz-090", "name": "Kidd Roofing", "trade": "roofing", "phone": "+1-512-671-7791", "website": "https://www.kiddroof.com/", "opening_hours": "Mo-Sa 08:00-17:00", "address": "1212 East Anderson Lane, Austin, 78752", "lat": 30.3350417, "lon": -97.6890734, "osm_id": "node/5157843388"}, {"id": "biz-091", "name": "Kingfisher Roofing", "trade": "roofing", "phone": "+1-512-831-7228", "website": "https://kingfisher-roofing.com/", "opening_hours": "Mo-Fr 07:30-18:00; Sa 07:30-13:00", "address": "911 Mc Phaul St, Austin, 78758", "lat": 30.3761567, "lon": -97.6925858, "osm_id": "node/12662168278"}, {"id": "biz-092", "name": "Longhorn Roofing", "trade": "roofing", "phone": "+1-512-478-2500; +1-512-572-3338", "website": "https://www.austinlonghornroofing.com/", "opening_hours": "Mo-Fr 08:00-17:00", "address": "708 Navigator Drive, Austin, 78717", "lat": 30.4873806, "lon": -97.7228167, "osm_id": "node/10151737354"}, {"id": "biz-093", "name": "Sixth Gen Roofing", "trade": "roofing", "phone": null, "website": null, "opening_hours": null, "address": "455 State Highway 195, Georgetown, 78633", "lat": 30.7067616, "lon": -97.6570235, "osm_id": "node/13305215791"}, {"id": "biz-094", "name": "Tarrytown Roofing", "trade": "roofing", "phone": "+1-512-777-1219", "website": "https://tarrytownroofing.com", "opening_hours": "24/7", "address": "1717 West 6th Street, Austin, 78703", "lat": 30.2755759, "lon": -97.7653211, "osm_id": "node/14467895069"}, {"id": "biz-095", "name": "The Roofer Plus", "trade": "roofing", "phone": "+1-512-430-0086", "website": "https://www.therooferplus.com/", "opening_hours": "Mo-Sa 07:00-21:00; \"Sunday: by appointment\"", "address": "3001 CR 282, Leander, 78641", "lat": 30.6212214, "lon": -97.9434915, "osm_id": "node/11730273082"}, {"id": "biz-096", "name": "The Roofing Guy", "trade": "roofing", "phone": "+1-469-925-3323", "website": "https://theroofingguy.co/", "opening_hours": "Tu 08:00-24:00; We-Fr 00:00-24:00; Sa 00:00-20:00; Su-Mo 08:00-20:00", "address": "2512 Wheless Lane, Austin, 78723", "lat": 30.3098918, "lon": -97.681625, "osm_id": "node/13585640244"}, {"id": "biz-097", "name": "Water Damage & Roofing of Austin", "trade": "roofing", "phone": "+1-512-820-6505", "website": "https://austinroofingandwaterdamage.com/", "opening_hours": null, "address": "9711 Beck Circle, Austin, 78758", "lat": 30.3761213, "lon": -97.7126767, "osm_id": "node/5490140529"}, {"id": "biz-098", "name": "Water Damage & Roofing of Cedar Park", "trade": "roofing", "phone": "+1-512-566-5510", "website": "https://cedarparkroofingandwaterdamage.com/", "opening_hours": null, "address": "305 Spanish Mustang Drive, Cedar Park, 78613", "lat": 30.5251378, "lon": -97.7587237, "osm_id": "node/5495412255"}]};

const SERVICES = {
  plumbing: ["drain cleaning", "leak repair", "water heater repair and replacement", "sewer line repair", "fixture installation", "repiping", "emergency plumbing"],
  hvac: ["AC repair", "furnace repair", "AC and furnace replacement", "seasonal maintenance", "duct cleaning", "thermostat installation", "emergency heating and cooling"],
  roofing: ["roof repair", "roof replacement", "leak repair", "roof inspection", "gutter installation", "storm damage repair"],
  electrical: ["outlet and switch installation", "panel upgrade", "ceiling fan installation", "EV charger installation", "troubleshooting and repair", "lighting installation"],
  carpentry: ["deck building and repair", "fence installation", "cabinet installation", "door installation", "trim and framing", "custom woodwork"],
  painting: ["interior painting", "exterior painting", "cabinet painting", "drywall repair and paint", "deck staining"],
};

const QUOTES = {
  plumbing: { drain_cleaning: [150, 350], water_heater_replacement: [1200, 3500], leak_repair: [150, 600], sewer_line_repair: [1500, 6000], fixture_installation: [200, 800] },
  hvac: { ac_repair: [150, 650], furnace_repair: [150, 800], ac_replacement: [4500, 12000], maintenance_visit: [75, 200], duct_cleaning: [300, 700] },
  roofing: { roof_repair: [350, 1500], roof_replacement: [8000, 25000], leak_repair: [350, 1200], roof_inspection: [150, 400], gutter_installation: [1000, 3000] },
  electrical: { outlet_installation: [150, 350], panel_upgrade: [1500, 4000], ceiling_fan_installation: [150, 400], ev_charger_installation: [500, 2000], troubleshooting_visit: [100, 300] },
  carpentry: { deck_build: [5000, 20000], fence_installation: [2000, 7000], cabinet_installation: [2000, 9000], door_installation: [300, 1000] },
  painting: { interior_room: [400, 1200], exterior_house: [3000, 8000], cabinet_painting: [1200, 3500] },
};

let CACHE = null;
async function loadData(env) {
  if (!CACHE) CACHE = DATA;
  return CACHE;
}
function dataBlock(data) {
  const bs = (data && data.businesses) || [];
  const by = {};
  for (const b of bs) by[b.trade] = (by[b.trade] || 0) + 1;
  return {
    metro: data.metro, refreshed: data.refreshed, total_businesses: bs.length,
    by_trade: by,
    with_phone: bs.filter((b) => b.phone).length,
    with_website: bs.filter((b) => b.website).length,
    with_opening_hours: bs.filter((b) => b.opening_hours).length,
    with_address: bs.filter((b) => b.address).length,
  };
}
async function dataBlockSafe(env) {
  try { return dataBlock(await loadData(env)); } catch { return { total_businesses: 0 }; }
}
function byId(data, id) { return data.businesses.find((b) => b.id === id) || null; }
function compact(b) {
  return { id: b.id, name: b.name, trade: b.trade, phone: b.phone, website: b.website, opening_hours: b.opening_hours, address: b.address };
}

// Honest availability: derived only from the opening_hours string in
// OSM. Returns {verdict, detail}. Never invents slots.
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
function nowAustin() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get("weekday")];
  return { day: wd, mins: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10) };
}
function dayMatches(spec, day) {
  spec = spec.trim();
  if (!spec) return true;
  for (const part of spec.split(",")) {
    const p = part.trim();
    if (!p) continue;
    if (p.includes("-")) {
      const [a, b] = p.split("-").map((s) => DAYS.indexOf(s.trim()));
      if (a < 0 || b < 0) continue;
      if (a <= b ? day >= a && day <= b : day >= a || day <= b) return true;
    } else if (DAYS.indexOf(p) === day) return true;
  }
  return false;
}
function availability(b) {
  const h = b.opening_hours;
  if (!h) return { verdict: "HOURS UNKNOWN", detail: "No opening_hours listed in OpenStreetMap for this business. Confirm by phone." };
  const raw = h.trim();
  if (raw === "24/7") return { verdict: "OPEN NOW", detail: "Listed as open 24/7 in OpenStreetMap. Confirm by phone before heading out." };
  const now = nowAustin();
  const segments = raw.split(";").flatMap((s) => s.split(/,(?=\s*(Mo|Tu|We|Th|Fr|Sa|Su)\b)/)).map((s) => s.trim()).filter(Boolean);
  let sawToday = false, openNow = false, nextOpen = null;
  for (const seg of segments) {
    const m = seg.match(/^(.*?)\s*(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
    if (/off|closed/i.test(seg)) {
      const dm = seg.match(/^([A-Za-z,\-\s]+)/);
      if (dm && dayMatches(dm[1], now.day)) sawToday = true;
      continue;
    }
    if (!m) continue;
    const daySpec = m[1] || "";
    const toMin = (s) => { const [hh, mm] = s.split(":").map(Number); return hh * 60 + mm; };
    const start = toMin(m[2]); let end = toMin(m[3]); if (end === 0) end = 1440;
    for (let off = 0; off < 7; off++) {
      const d = (now.day + off) % 7;
      if (!dayMatches(daySpec, d)) continue;
      if (off === 0) {
        sawToday = true;
        if (now.mins >= start && now.mins < end) openNow = true;
        else if (now.mins < start && !nextOpen) nextOpen = `today at ${m[2]}`;
      } else if (!nextOpen) { nextOpen = `${DAYS[d]} at ${m[2]}`; }
      if (off === 0) break;
    }
  }
  if (openNow) return { verdict: "OPEN NOW", detail: `Austin local time falls inside the listed hours (${raw}). Confirm by phone before heading out.`, next_open: null };
  if (sawToday || nextOpen) return { verdict: "CLOSED", detail: `Austin local time falls outside the listed hours (${raw}). Confirm by phone, hours can change.`, next_open: nextOpen };
  return { verdict: "HOURS UNKNOWN", detail: `Opening hours are listed (${raw}) but in a format this server cannot parse reliably. Confirm by phone.` };
}
// === END DATA LAYER ==================================================


// === TOOLS (per-server) ==============================================
const TRADES = ["plumbing", "hvac", "roofing", "electrical", "carpentry", "painting"];

// --- J2 contractor_check orchestration (synergy spec, BUILD-NOW) ----
// Calls sibling servers over Cloudflare service bindings via
// fleetFetch (a Worker fetching a *.workers.dev URL gets error
// 1042; fixed 2026-12-28). No imports, no shared DB. A failed or
// slow leg degrades the verdict
// to PARTIAL with the leg named; the call itself never fails.
const SIBLINGS = {
  permits: { binding: "PERMITS_MCP", url: "https://permits-mcp.jzeichner.workers.dev/mcp" },
  license: { binding: "LICENSE_ROSTER_MCP", url: "https://license-roster-mcp.jzeichner.workers.dev/mcp" },
};
const BOARD_LABEL = { TX: "TX-TDLR", CO: "CO-DORA", CT: "CT-ELICENSE" };
async function callSibling(sibling, tool, args, env) {
  const res = await fleetFetch(env, sibling.binding, sibling.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "local-services-mcp/1.0 contractor_check" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } }),
    signal: AbortSignal.timeout(8000),
  });
  const text0 = await res.text();
  if (text0.includes("error code: 1042")) throw new Error("sibling unreachable: Cloudflare 1042 on a workers.dev fetch from a Worker; the service binding for this leg is missing or misnamed (fleet fix 2026-12-28)");
  let body = null;
  try { body = JSON.parse(text0); } catch { throw new Error("sibling returned non-JSON (HTTP " + res.status + ")"); }
  const result = (body && body.result) || {};
  const texts = (result.content || []).filter((c) => c.type === "text").map((c) => c.text);
  if (result.isError) throw new Error(texts[0] || "sibling returned an error");
  let parsed = null;
  try { parsed = JSON.parse(texts[0]); } catch { /* keep raw text */ }
  return { parsed, raw: texts[0] || "", source_line: texts[1] || (parsed && parsed.source ? "Source: " + parsed.source : null) };
}
function findBusiness(data, name) {
  const q = String(name || "").toLowerCase().trim();
  if (!q) return null;
  return data.businesses.find((b) => b.name.toLowerCase() === q)
    || data.businesses.find((b) => b.name.toLowerCase().includes(q) || q.includes(b.name.toLowerCase()))
    || null;
}
async function contractorCheckCore(name, city, state, data, env) {
  const legs = {};
  const degraded = [];
  // (a) Own leg: business record + agent-readiness.
  const b = findBusiness(data, name);
  const readiness = b ? { has_phone: !!b.phone, has_website: !!b.website, has_hours: !!b.opening_hours, score_of_3: (b.phone ? 1 : 0) + (b.website ? 1 : 0) + (b.opening_hours ? 1 : 0) } : null;
  legs.business = { status: b ? "found" : "not_found", as_of: data.refreshed, source_line: SOURCE_LINE, business: b ? compact(b) : null, agent_readiness: readiness };
  // (b) Permits leg and (c) license leg run in parallel, each with
  // its own 8s timeout inside callSibling.
  let permitsSummary = { permits_last_24_months: null, open_count: null, expired_count: null };
  const permitCities = ["austin", "chicago", "nyc"];
  const permitsLeg = async () => {
  if (!permitCities.includes(String(city).toLowerCase())) {
    legs.permits = { status: "UNAVAILABLE", reason: `permits leg does not cover ${city}`, as_of: null, source_line: null };
    degraded.push("permits");
  } else {
    try {
      const r = await callSibling(SIBLINGS.permits, "permit_search", { city: String(city).toLowerCase(), name: name }, env);
      const p = r.parsed || {};
      const arr = p.permits || p.results || p.rows || null;
      if (Array.isArray(arr)) {
        const cutoff = Date.now() - 24 * 30.44 * 24 * 3600 * 1000;
        const recent = arr.filter((x) => { const d = Date.parse(x.issue_date || x.issued_date || x.date || ""); return isNaN(d) || d >= cutoff; });
        permitsSummary = { permits_last_24_months: recent.length, open_count: recent.filter((x) => /active|issued|open|progress/i.test(String(x.status || ""))).length, expired_count: recent.filter((x) => /expired/i.test(String(x.status || ""))).length };
      } else if (typeof p.count === "number" || typeof p.total === "number") {
        permitsSummary.permits_last_24_months = p.count ?? p.total;
      }
      legs.permits = { status: "ok", as_of: p.as_of || p.generated_at || new Date().toISOString(), source_line: r.source_line, summary: permitsSummary, detail: p.verdict || p.detail || undefined };
    } catch (e) {
      legs.permits = { status: "UNAVAILABLE", reason: String(e.message || e).slice(0, 160), as_of: null, source_line: null };
      degraded.push("permits");
    }
  }
  };
  // (c) License leg.
  let lic = { verdict: null, license_number: null, status: null, expiration_date: null, fleet_ref: null };
  const board = BOARD_LABEL[state] ? state : null;
  const licenseLeg = async () => {
  if (!board) {
    legs.license = { status: "UNAVAILABLE", reason: `license leg covers TX, CO and CT only, not ${state}`, as_of: null, source_line: null };
    degraded.push("license");
  } else {
    try {
      const r = await callSibling(SIBLINGS.license, "check_license", { board, name: name }, env);
      const p = r.parsed || {};
      const rec = p.record || {};
      lic = { verdict: p.verdict || null, license_number: rec.license_number || p.license_number || null, license_type: rec.license_type || null, status: rec.status || p.verdict || null, expiration_date: rec.expiration_date || null, days_to_expiry: rec.days_to_expiry ?? null, holder: rec.name || null };
      if (lic.license_number) {
        lic.fleet_ref = `license-roster:${BOARD_LABEL[board]}:${lic.license_number}`;
        lic.wrf_row = { roster_id: "cust_<api-tiers customer id>", entity: { kind: "license", fleet_ref: lic.fleet_ref, display_name: rec.name || name, jurisdiction: board, attributes: { license_type: rec.license_type || null, expiration_date: rec.expiration_date || null } }, watch: { events: ["expiry_30d", "discipline_new", "status_change"], channels: ["webhook", "email"] } };
      }
      legs.license = { status: "ok", as_of: p.as_of || p.generated_at || new Date().toISOString(), source_line: r.source_line, license: lic };
    } catch (e) {
      legs.license = { status: "UNAVAILABLE", reason: String(e.message || e).slice(0, 160), as_of: null, source_line: null };
      degraded.push("license");
    }
  }
  };
  await Promise.all([permitsLeg(), licenseLeg()]);
  // degraded order normalized for stable verdict strings
  const order = ["permits", "license"];
  degraded.sort((x, y) => order.indexOf(x) - order.indexOf(y));
  // Verdict. Never the word safe as a verdict.
  const flags = [];
  if (lic.verdict === "EXPIRED") flags.push("license is EXPIRED");
  if (lic.verdict === "DISCIPLINED") flags.push("license carries discipline");
  if (permitsSummary.expired_count) flags.push(`${permitsSummary.expired_count} expired permit(s) in the last 24 months`);
  if (b && lic.verdict === "NOT_FOUND") flags.push("no license record found on the state board for this name, license could not be confirmed");
  if (b && readiness && readiness.score_of_3 === 0) flags.push("business lists no phone, website or hours in the public record");
  let base;
  if (!b && (!lic.verdict || lic.verdict === "NOT_FOUND") && !permitsSummary.permits_last_24_months) base = "INSUFFICIENT DATA";
  else if (flags.length) base = "HIRE WITH CARE";
  else if (lic.verdict === "VALID" || lic.verdict === "EXPIRING") base = "NO RED FLAGS FOUND";
  else if (!b && !lic.verdict) base = "INSUFFICIENT DATA";
  else base = "HIRE WITH CARE";
  const verdict = degraded.length ? `PARTIAL: ${degraded.join(" and ")} leg unavailable. Base verdict: ${base}` : base;
  return { verdict, base_verdict: base, degraded_legs: degraded, flags, name, city, state, legs, license: lic, permits: permitsSummary };
}
const TOOLS = {
  search_businesses: {
    title: "Search Businesses",
    description: "Who are the real plumbers / HVAC techs / roofers near Austin? Searches real home-services businesses in the Austin, TX metro by trade (plumbing, HVAC, roofing, electrical, carpentry, painting) and optional keyword, and returns a verdict count plus compact records with phone, website, hours, and address from OpenStreetMap. Call first when a user needs a tradesperson near Austin.",
    example: 'search_businesses with {"trade":"plumbing"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade to search: one of plumbing, hvac, roofing, electrical, carpentry, painting. Coverage is the Austin, TX metro.", type: "string", enum: TRADES }, query: { description: "Optional keyword fragment matched against business names and details.", type: "string" }, open_now: { description: "When true, return only businesses whose listed OpenStreetMap hours say they are open right now (Austin local time).", type: "boolean" } }, required: [] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, count: { type: "number" }, businesses: { type: "array" } }, ["verdict", "count"]),
    annotations: READ_ONLY,
    async run(args, data) {
      let list = data.businesses.slice();
      if (args.trade) list = list.filter((b) => b.trade === args.trade);
      if (args.query) { const q = String(args.query).toLowerCase(); list = list.filter((b) => (b.name + " " + (b.address || "")).toLowerCase().includes(q)); }
      if (args.open_now) list = list.filter((b) => availability(b).verdict === "OPEN NOW");
      return dataResult({ verdict: `${list.length} matching businesses in the Austin, TX metro${args.trade ? " for trade " + args.trade : ""}.`, count: list.length, businesses: list.slice(0, 20).map(compact), note: list.length > 20 ? "Showing first 20. Narrow with query or trade." : undefined }, data);
    },
  },
  get_info: {
    title: "Get Business Info",
    description: "What are this business's full details? Pass a business id from search_businesses and get the complete structured record: name, trade, phone, website, opening_hours, street address, coordinates, and the OpenStreetMap node reference. Fields OpenStreetMap does not list are returned as null, never invented.",
    example: 'get_info with {"business_id":"biz-057"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-057\".", type: "string" } }, required: ["business_id"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, business: { type: "object" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      return dataResult({ verdict: `${b.name} (${b.trade}) in the Austin, TX metro. Phone ${b.phone || "not listed"}, website ${b.website || "not listed"}, hours ${b.opening_hours || "not listed"}.`, business: b }, data);
    },
  },
  get_services: {
    title: "Get Services by Trade",
    description: "What jobs does this trade actually cover? Lists the typical services for a home-services trade (for example the standard plumbing job list), so a user's problem can be matched to the right trade and service name before searching for businesses or asking for a ballpark quote. The list is the trade's standard catalog, not what any one business offers; use search_businesses to find actual providers for a job and get_quote for a ballpark price on one job.",
    example: 'get_services with {"trade":"hvac"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade whose typical service list to return: one of plumbing, hvac, roofing, electrical, carpentry, painting.", type: "string", enum: TRADES } }, required: ["trade"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" }, services: { type: "array" } }, ["verdict", "services"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const s = SERVICES[args.trade];
      if (!s) return toolError(`Unknown trade ${args.trade}. Valid trades: ${TRADES.join(", ")}.`);
      const count = data.businesses.filter((b) => b.trade === args.trade).length;
      return dataResult({ verdict: `${s.length} typical ${args.trade} services. ${count} Austin metro businesses in this dataset list this trade.`, trade: args.trade, services: s, business_count: count }, data);
    },
  },
  check_availability: {
    title: "Check Availability",
    description: "Is this business open right now? Answers only from the opening_hours listed in OpenStreetMap, in Austin local time: OPEN NOW, CLOSED with the next listed opening, or HOURS UNKNOWN when no hours are listed. It never invents booked slots; always confirm by phone.",
    example: 'check_availability with {"business_id":"biz-027"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-027\".", type: "string" } }, required: ["business_id"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      const a = availability(b);
      return dataResult({ verdict: `${a.verdict}: ${b.name}. ${a.detail}`, business_id: b.id, name: b.name, availability: a.verdict, detail: a.detail, next_open: a.next_open || null, opening_hours: b.opening_hours, phone: b.phone, confirm: `Confirm by phone${b.phone ? " at " + b.phone : ""} before relying on this.` }, data);
    },
  },
  get_quote: {
    title: "Get Ballpark Quote",
    description: "What should this home-service job roughly cost? Returns a ballpark price range for a common job by trade and service key, from published US home-service market price ranges, clearly labeled a ballpark estimate only. It is not a binding quote from any named business; the binding price comes from the business itself.",
    example: 'get_quote with {"trade":"plumbing","service":"water_heater_replacement"}',
    inputSchema: { type: "object", properties: { trade: { description: "Trade for the ballpark range: one of plumbing, hvac, roofing, electrical, carpentry, painting.", type: "string", enum: TRADES }, service: { description: "Service key for the job, from get_services (for example \"water_heater_replacement\").", type: "string" } }, required: ["trade", "service"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const cat = QUOTES[args.trade];
      if (!cat) return toolError(`Unknown trade ${args.trade}. Valid trades: ${TRADES.join(", ")}.`);
      const key = String(args.service || "").toLowerCase().replace(/[\s-]+/g, "_");
      const range = cat[key];
      if (!range) return toolError(`No ballpark range for ${args.trade}/${args.service}. Available services for ${args.trade}: ${Object.keys(cat).join(", ")}.`);
      return dataResult({ verdict: `BALLPARK ESTIMATE ONLY: ${args.trade} ${key.replace(/_/g, " ")} typically runs $${range[0]} to $${range[1]} in published US market ranges. Not a binding quote from any business.`, trade: args.trade, service: key, ballpark_low_usd: range[0], ballpark_high_usd: range[1], label: "Ballpark estimate from published US home-service price ranges, not a binding quote.", next_step: "Pick a business with search_businesses and confirm the real price by phone." }, data);
    },
  },
  request_booking: {
    title: "Request Booking (Lead Packet)",
    description: "How do I hand this job to the business? Builds a booking lead packet for one business: its phone and website plus a structured summary of the requested service, problem description, and preferred time, ready for an agent or human to hand off. This does NOT confirm a booking; the booking is only real once the business confirms it by phone or through its own site.",
    example: 'request_booking with {"business_id":"biz-057","service":"drain cleaning","description":"Kitchen sink will not drain"}',
    inputSchema: { type: "object", properties: { business_id: { description: "Business id from search_businesses, for example \"biz-057\".", type: "string" }, service: { description: "The service being requested, for example \"drain cleaning\".", type: "string" }, description: { description: "Free-text description of the problem or job, carried into the lead packet (for example \"Kitchen sink will not drain\").", type: "string" }, preferred_time: { description: "Preferred time as free text (for example \"tomorrow morning\"); passed through to the business, never confirmed by this server.", type: "string" }, customer_name: { description: "Customer name to put on the lead packet.", type: "string" } }, required: ["business_id", "service"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const b = byId(data, args.business_id);
      if (!b) return toolError(`No business with id ${args.business_id}. Run search_businesses first to get a valid id.`);
      const summary = [`Service: ${args.service}`, args.description ? `Problem: ${args.description}` : null, args.preferred_time ? `Preferred time: ${args.preferred_time}` : null, args.customer_name ? `Customer: ${args.customer_name}` : null].filter(Boolean).join(". ");
      return dataResult({ verdict: `LEAD PACKET READY, BOOKING NOT CONFIRMED: contact ${b.name}${b.phone ? " at " + b.phone : ""} to book. This server does not confirm bookings.`, status: "not_confirmed_lead_packet", business: compact(b), request_summary: summary, handoff: `Call ${b.phone || "the business (no phone listed)"}${b.website ? " or use " + b.website : ""} and give them the request summary. The booking exists only when the business confirms it.` }, data);
    },
  },
  emergency_triage: {
    title: "Emergency Triage",
    description: "This home problem is urgent — who do I call and what do I do first? Triage from the symptom: returns the likely trade, an urgency verdict, immediate safety steps (shut off the main water valve for a burst pipe; leave the house and call the gas utility for a gas smell), plus Austin businesses in that trade with phones, 24/7 listings first.",
    example: 'emergency_triage with {"symptom":"burst pipe flooding kitchen"}',
    inputSchema: { type: "object", properties: { symptom: { description: "The urgent problem in plain words, for example \"burst pipe flooding kitchen\" or \"smell of gas\".", type: "string" } }, required: ["symptom"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const s = String(args.symptom || "").toLowerCase();
      let trade = "plumbing", urgency = "URGENT", steps = ["Stop using the affected fixture or area until it is checked."];
      if (/gas|smell.*egg|rotten egg/.test(s)) { trade = "plumbing"; urgency = "EMERGENCY"; steps = ["Leave the house immediately, do not flip switches or light anything.", "From outside, call 911 or your gas utility emergency line.", "Do not re-enter until the utility or fire department says it is safe."]; }
      else if (/burst|flood|leak|pipe|sewer|drain|water heater|toilet|no water/.test(s)) { trade = "plumbing"; urgency = "EMERGENCY"; steps = ["Shut off the main water valve (usually near the street meter or where the main line enters the house).", "Turn off power to affected areas if water is near outlets or appliances.", "Move valuables off the floor and start removing standing water if safe."]; }
      else if (/spark|shock|burning smell|breaker|outage|no power|panel/.test(s)) { trade = "electrical"; urgency = "EMERGENCY"; steps = ["Do not touch sparking or hot outlets or panels.", "Turn off the affected breaker if you can do so safely and dry-handed.", "If there is fire or smoke, leave and call 911."]; }
      else if (/roof|shingle|ceiling.*(leak|stain|drip)|storm damage/.test(s)) { trade = "roofing"; urgency = "URGENT"; steps = ["Put a container under any active drip and move items away from the wet area.", "Do not climb on a wet or damaged roof.", "Photograph the damage from the ground for the roofer and any insurance claim."]; }
      else if (/no heat|furnace|no ac|air condition|hvac|freezing|carbon monoxide/.test(s)) { trade = "hvac"; urgency = "URGENT"; steps = ["Check the thermostat batteries and the breaker for the unit.", "If you smell gas or a carbon monoxide alarm sounds, leave and call 911.", "Use safe supplemental heat only, never ovens or grills indoors."]; }
      else if (/door|deck|fence|tree.*(fall|damage)|cabinet/.test(s)) { trade = "carpentry"; urgency = "STANDARD"; steps = ["Secure the area so people and pets stay clear of the damage."]; }
      const list = data.businesses.filter((b) => b.trade === trade).sort((a, b2) => ((b2.opening_hours === "24/7") - (a.opening_hours === "24/7")) || ((b2.phone ? 1 : 0) - (a.phone ? 1 : 0))).slice(0, 5);
      return dataResult({ verdict: `${urgency}: symptom points to trade ${trade}. Do the safety steps first, then call a business below and confirm by phone.`, likely_trade: trade, urgency, safety_steps: steps, call_first: list.map(compact), note: "If anyone is in danger, call 911 first. This triage is guidance, not a diagnosis." }, data);
    },
  },
  contractor_check: {
    title: "Contractor Check (Joined)",
    description: "Should I hire this contractor? Runs a joined check on one contractor or home-services business across three live sources — this server's Austin business record and agent-readiness facts, permit history by business name from the permits MCP server, and license status on the state board (TX TDLR, CO DORA, CT eLicense) from the license roster MCP server — and returns the verdict first: HIRE WITH CARE, NO RED FLAGS FOUND, or INSUFFICIENT DATA, degrading to PARTIAL with the unavailable leg named. Never a guarantee; confirm by phone.",
    example: 'contractor_check with {"name":"TruTec Electric"}',
    inputSchema: { type: "object", properties: { name: { description: "Contractor or home-services business name to check, for example \"TruTec Electric\".", type: "string" }, city: { description: "Optional city to narrow the permit-history leg of the check.", type: "string" }, state: { description: "Optional state code for the license leg (boards covered: TX TDLR, CO DORA, CT eLicense).", type: "string" } }, required: ["name"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data, callCtx) {
      const out = await contractorCheckCore(String(args.name || ""), args.city || "Austin", String(args.state || "TX").toUpperCase(), data, callCtx && callCtx.env);
      return dataResult(out, data);
    },
  },
  contractor_check_batch: {
    title: "Contractor Check Batch (Keyed)",
    description: "Should I hire any of these contractors? The batch contractor_check for agencies and property managers: runs the same three-leg joined check for up to 25 business names in one call and returns one verdict block per name. This is a keyed tool, part of the paid motion: anonymous callers get the free API key signup message instead of results, and a free key works across the whole fleet.",
    example: 'contractor_check_batch with {"names":["TruTec Electric","Kidd Roofing"]}',
    inputSchema: { type: "object", properties: { names: { description: "Up to 25 contractor or business names to check in one call.", type: "array", items: { type: "string" }, maxItems: 25 }, city: { description: "Optional city applied to every name's permit-history leg.", type: "string" }, state: { description: "Optional state code applied to every name's license leg (TX, CO, or CT boards).", type: "string" } }, required: ["names"] },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data, callCtx) {
      if (!callCtx || !callCtx.auth) {
        return toolError(`contractor_check_batch is a keyed tool for agencies and property managers. A free API key unlocks it and works across the whole fleet: sign up with your email at ${KEY_SIGNUP_URL} and send the key as an Authorization: Bearer header with your MCP requests. Single contractor_check calls stay free and anonymous.`);
      }
      const names = (args.names || []).slice(0, 25).map(String);
      if (!names.length) return toolError("names must be a non-empty array of up to 25 business names.");
      const city = args.city || "Austin", state = String(args.state || "TX").toUpperCase();
      const results = [];
      for (let i = 0; i < names.length; i += 5) {
        results.push(...await Promise.all(names.slice(i, i + 5).map((n) => contractorCheckCore(n, city, state, data, callCtx && callCtx.env))));
      }
      const counts = {};
      for (const r of results) counts[r.base_verdict] = (counts[r.base_verdict] || 0) + 1;
      return dataResult({ verdict: `Batch contractor check for ${results.length} names in ${city}, ${state}: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}. Per-name detail below.`, count: results.length, summary_counts: counts, results }, data);
    },
  },
  template_stats: {
    title: "Template Stats",
    description: "How good is the business data behind this server? Reports total businesses, counts by trade, how many list a phone, website, opening hours, or address, the pilot metro, and the refresh date. Call it to judge coverage and data quality before relying on search results, or when auditing the template for a new metro.",
    example: 'template_stats with {}',
    inputSchema: { type: "object", properties: {} },
    outputSchema: envelopeSchema({ verdict: { type: "string" } }, ["verdict"]),
    annotations: READ_ONLY,
    async run(args, data) {
      const block = dataBlock(data);
      return dataResult({ verdict: `${block.total_businesses} real businesses in the ${block.metro} dataset, refreshed ${block.refreshed}. ${block.with_phone} list a phone, ${block.with_website} a website, ${block.with_opening_hours} opening hours.`, stats: block }, data);
    },
  },
};
// === END TOOLS =======================================================

