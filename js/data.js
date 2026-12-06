/* ==========================================================================
   js/data.js — Prepared Nainital Jan 4–7 Dataset & Visual Media Catalog
   (Separated from sync/secrets: zero personal phones, zero API keys, zero Sheet IDs)
   ========================================================================== */
(() => {
  "use strict";

  window.TripApp = window.TripApp || {};

  const PHOTO_MAP = {
  "naini_lake": {
    "file": "Boating_scene_nainital.jpg",
    "ctx": "Location Photo · Rowboats on Naini Lake"
  },
  "naina_devi": {
    "file": "Naina_devi_temple_at_Nainital.jpg",
    "ctx": "Location Photo · Maa Naina Devi Temple"
  },
  "mall_road": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Location Photo · Mall Road Promenade"
  },
  "snow_view": {
    "file": "Nainital_Snow_View_Point_2024.jpg",
    "ctx": "Location Photo · Snow View Point"
  },
  "zoo": {
    "file": "Red_Panda_in_Nainital_Zoo_India.jpg",
    "ctx": "Location Photo · Red Panda at Nainital Zoo"
  },
  "tiffin_top": {
    "file": "Tiffin-top_Nainital.jpg",
    "ctx": "Location Photo · Dorothy's Seat, Tiffin Top"
  },
  "naina_peak": {
    "file": "Naina_peak_Nainital.JPG",
    "ctx": "Location Photo · Naina Peak (Cheena Peak)"
  },
  "eco_caves": {
    "file": "Nainital_Lake_view_(95280).jpg",
    "ctx": "Representative Hilltop & Lake View"
  },
  "pangot": {
    "file": "Pangot.jpg",
    "ctx": "Location Photo · Pangot Oak & Pine Hamlet"
  },
  "kainchi_dham": {
    "file": "Early_morning_Glimpse_of_Kainchi_Dham_Nainital_2023.jpg",
    "ctx": "Location Photo · Shree Kainchi Dham Ashram"
  },
  "bhimtal": {
    "file": "Bhimtal_lake_-_Uttarakhand.jpg",
    "ctx": "Location Photo · Bhimtal Lake & Island"
  },
  "himalaya_darshan": {
    "file": "Himalayan_range_as_viewed_from_Himalaya_darshan_point,_Nainital.jpg",
    "ctx": "Location Photo · Himalayan Range from Himalaya Darshan"
  },
  "camels_back": {
    "file": "Way_to_Jageshwar_Temple_Almora.jpg",
    "ctx": "Representative Kumaon Pine & Cedar Ridge"
  },
  "hanuman_garhi": {
    "file": "Hanuman_Garh_Nainital.jpg",
    "ctx": "Location Photo · Hanuman Garhi Temple"
  },
  "raj_bhawan": {
    "file": "Governor_House,_Nainital,_Uttarakhand,_India.jpg",
    "ctx": "Location Photo · Lok Bhavan / Raj Bhawan"
  },
  "st_john": {
    "file": "St_John_in_the_Wilderness_Church,_Sukhatal,_Mallital,_Nainital,_Uttarakhand,_India.jpg",
    "ctx": "Location Photo · 1846 St. John Church"
  },
  "sattal": {
    "file": "SatTal.jpg",
    "ctx": "Location Photo · Sattal Forest Lakes"
  },
  "naukuchiatal": {
    "file": "Naukuchiatal,Uttarakhand.jpg",
    "ctx": "Location Photo · Nine-Cornered Naukuchiatal"
  },
  "sariyatal": {
    "file": "Good_Morning_Palampur!_(3827915471).jpg",
    "ctx": "Representative Himalayan Valley & Garden"
  },
  "ghorakhal_temple": {
    "file": "Ghorakhal_temple.jpg",
    "ctx": "Location Photo · Golu Devta Temple, Ghorakhal"
  },
  "mukteshwar": {
    "file": "Chauli_Ki_Jali,_Mukteshwar.jpg",
    "ctx": "Location Photo · Chauli Ki Jali Cliffs"
  },
  "khurpatal": {
    "file": "Khurpatal,_Nainital.jpg",
    "ctx": "Location Photo · Emerald Khurpatal Lake"
  },
  "thandi_sadak": {
    "file": "Naini_Lake,_Nainital,_Uttarakhand,_India.jpg",
    "ctx": "Location Photo · Shaded Naini Lake Shore"
  },
  "tibetan_monastery": {
    "file": "Front_Sani_Kani_Khar_Zanskar_Jun24_A7CR_00792.jpg",
    "ctx": "Representative Himalayan Buddhist Monastery"
  },
  "boathouse_club": {
    "file": "Naini_Lake,_Nainital,_Uttarakhand,_India.jpg",
    "ctx": "Location View · Mallital Yacht & Lakefront"
  },
  "anupam": {
    "file": "Indian_Thali.jpg",
    "ctx": "Representative Kumaoni & North Indian Thali"
  },
  "sonam_momos": {
    "file": "Veg_Boiled_Momos.JPG",
    "ctx": "Representative Steamed Tibetan Momos"
  },
  "tamang_momos": {
    "file": "Veg_Boiled_Momos.JPG",
    "ctx": "Representative Steamed Tibetan Momos"
  },
  "tib_eat": {
    "file": "Thukpa.jpg",
    "ctx": "Representative Tibetan Thukpa (Closed Alert)"
  },
  "thf_lakehouse": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Specialty Coffee & Bakery"
  },
  "luckies_cafe": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Morning Coffee & Bakehouse"
  },
  "cafe_chica": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Heritage Garden Cafe"
  },
  "iheart_cafe": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Bhimtal Brunch Cafe"
  },
  "cafe_lakeside": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Lakeside Cafe"
  },
  "simz_cafe": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Thandi Sadak Cafe"
  },
  "firangi_cafe": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Highway Cafe Stop"
  },
  "rosies_cafe": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Mangoli Valley Cafe"
  },
  "cafe_de_mall": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Mall Road Coffee Stop"
  },
  "eeja_pangot": {
    "file": "Latte_art.jpg",
    "ctx": "Representative Pangot Village Cafe"
  },
  "sakleys": {
    "file": "Carrot_cake.jpg",
    "ctx": "Representative 1944 Pastry & Carrot Cake"
  },
  "bakers_hut": {
    "file": "Carrot_cake.jpg",
    "ctx": "Representative Bakery (Closed Alert)"
  },
  "mamus_sweets": {
    "file": "Carrot_cake.jpg",
    "ctx": "Representative Kumaoni Sweets & Bakery"
  },
  "chocolate_room": {
    "file": "Hot_chocolate.jpg",
    "ctx": "Representative Hot Chocolate & Fondue"
  },
  "zoobys": {
    "file": "Chicken_Biryani.jpg",
    "ctx": "Representative Mughlai & Biryani Dining"
  },
  "machan": {
    "file": "Chicken_Biryani.jpg",
    "ctx": "Representative Mall Road Multi-Cuisine"
  },
  "embassy_mall": {
    "file": "Chicken_Biryani.jpg",
    "ctx": "Representative 1964 Mall Road Diner"
  },
  "shiva_restaurant": {
    "file": "Indian_Thali.jpg",
    "ctx": "Representative Pure-Veg Kumaoni Thali"
  },
  "giannis_mall": {
    "file": "Indian_Thali.jpg",
    "ctx": "Representative Pure-Veg Family Meal"
  },
  "zen_yum_cha": {
    "file": "Thukpa.jpg",
    "ctx": "Representative Pan-Asian & Dim Sum"
  },
  "beracah_kitchen": {
    "file": "Thukpa.jpg",
    "ctx": "Representative Himalayan Thukpa & Momos"
  },
  "lake_hill_naukuchia": {
    "file": "Naukuchiatal,Uttarakhand.jpg",
    "ctx": "Naukuchiatal Lakeside Dining View"
  },
  "aries_observatory": {
    "file": "3.6_m_Devasthal_Optical_telescope,_India.jpg",
    "ctx": "Representative ARIES Observatory Telescope"
  },
  "paragliding_bhimtal": {
    "file": "Paragliding.2.jpg",
    "ctx": "Representative Tandem Paragliding"
  },
  "tibetan_market": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mallital Bazaar Reference"
  },
  "bara_bazar": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Historic Bara Bazar Reference"
  },
  "pahari_store_candles": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mallital Souvenir & Candle Reference"
  },
  "bhowali_market": {
    "file": "Early_morning_Glimpse_of_Kainchi_Dham_Nainital_2023.jpg",
    "ctx": "Bhowali–Kainchi Corridor View"
  },
  "woodland_waterfall": {
    "file": "Bhalugad_Waterfall_near_Nainital_Uttarakhand.jpg",
    "ctx": "Location View · Kumaon Forest Waterfall"
  },
  "butterfly_bhimtal": {
    "file": "Bhimtal_lake_-_Uttarakhand.jpg",
    "ctx": "Bhimtal June Estate Corridor View"
  },
  "lands_end": {
    "file": "Khurpatal,_Nainital.jpg",
    "ctx": "Khurpatal Valley View from Bara Pathar"
  },
  "lovers_point": {
    "file": "Khurpatal,_Nainital.jpg",
    "ctx": "Bara Pathar Ridge View"
  },
  "kilbury_sanctuary": {
    "file": "Pangot.jpg",
    "ctx": "Kilbury–Pangot Forest Reserve View"
  },
  "stay_classic": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mall Road Lakefront Stay Zone"
  },
  "stay_shervani": {
    "file": "Nainital_Lake_view_(95280).jpg",
    "ctx": "Ayarpatta / Mallital Stay Zone"
  },
  "stay_fern_bhimtal": {
    "file": "Bhimtal_lake_-_Uttarakhand.jpg",
    "ctx": "Bhimtal Hillside Stay Zone"
  },
  "bd_pandey_hospital": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mallital Town Emergency Reference"
  },
  "kumaun_medical": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mallital Pharmacy Reference"
  },
  "fuel_tallital": {
    "file": "Boating_scene_nainital.jpg",
    "ctx": "Tallital Entry Fuel Reference"
  },
  "atm_sbi_mallital": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mall Road Bank & ATM Reference"
  },
  "taxi_tallital": {
    "file": "Boating_scene_nainital.jpg",
    "ctx": "Tallital Cab Hub Reference"
  },
  "dehradun_drive": {
    "file": "Way_to_Jageshwar_Temple_Almora.jpg",
    "ctx": "Dehradun–Nainital Hill Drive"
  },
  "hotel_base": {
    "file": "Nainital,_Mall_Road.jpg",
    "ctx": "Mallital Base Check-In"
  },
  "dehradun_return": {
    "file": "Bhimtal_lake_-_Uttarakhand.jpg",
    "ctx": "Bhimtal–Dehradun Return Route"
  }
};

  const WIKI_PLACES = [
  {
    "id": "naini_lake",
    "name": "Naini Lake Boating",
    "cat": "Nature",
    "zone": "Mallital",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "6:00 AM–6:00 PM (Winter boats ~5:00 PM)",
    "cost": 160,
    "phone": "0135-2559898",
    "address": "Mallital / Tallital Boat Stand, Nainital",
    "status": "Verified",
    "famous": "Activities: Full-round wooden rowboat (₹420–₹500), half-round boat, paddle boats (₹210/hr), golden-hour lake reflection photos.",
    "notes": "Full-round rowboat ₹420–₹500/boat (~₹125–₹160/pp split 4 ways); half-round ₹320; paddle boat ₹210/hr."
  },
  {
    "id": "naina_devi",
    "name": "Maa Naina Devi Temple",
    "cat": "Temple",
    "zone": "Mallital",
    "rating": 4.8,
    "closedDay": "None",
    "hours": "6:00 AM–10:00 PM daily",
    "cost": 0,
    "phone": "05942-235001",
    "address": "North Shore Naini Lake, Mallital",
    "status": "Verified",
    "famous": "Highlights: Shakti Peeth darshan, evening aarti bells by the lakefront, giant Peepal tree courtyard & Tibetan Market right outside.",
    "notes": "Shakti Peeth rebuilt after 1880 landslide; free entry; wear thick socks on freezing stone courtyard."
  },
  {
    "id": "mall_road",
    "name": "Mall Road (G.B. Pant Marg)",
    "cat": "Walk",
    "zone": "Mallital",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "24h (Vehicles banned 6:00 PM–9:00 PM)",
    "cost": 0,
    "phone": "",
    "address": "Mallital to Tallital Lakefront",
    "status": "Conflict Flagged",
    "famous": "Activities & Snacks: Evening pedestrian lake walk (6–9 PM), roasted bhutta/chestnuts, hot bun-maska chai, woolen & candle shopping.",
    "notes": "Evening vehicle ban 6–9 PM (May–Oct extended 4–10 PM); shops shut ~9:00–9:30 PM in January."
  },
  {
    "id": "snow_view",
    "name": "Snow View Point & Aerial Ropeway",
    "cat": "Sightseeing",
    "zone": "Mallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "Ropeway 10:00 AM–4:00 PM (Winter)",
    "cost": 300,
    "phone": "05942-235772",
    "address": "Poplar Estate, Mallital",
    "status": "Conflict Flagged",
    "famous": "Activities: 3-min steep Aerial Ropeway cable car ride, Nanda Devi & Trishul peak telescopes, hot Maggi/chai stalls & Tibetan prayer flags.",
    "notes": "Official RT ₹300 Adult / ₹200 Child (some visitors report ₹390 w/ taxes); crisp Nanda Devi views before noon."
  },
  {
    "id": "zoo",
    "name": "G.B. Pant High Altitude Zoo",
    "cat": "Sightseeing",
    "zone": "Tallital",
    "rating": 4.4,
    "closedDay": "Thu",
    "hours": "10:00 AM–4:30 PM (Closed Thursdays)",
    "cost": 150,
    "phone": "05942-237927",
    "address": "Sher Ka Danda Hill, Tallital",
    "status": "Verified",
    "famous": "Wildlife Highlights: Red Panda, Snow Leopard, Himalayan Black Bear, Siberian Tiger, Steppe Eagle & Lady Amherst's Pheasant.",
    "notes": "CLOSED THURSDAYS! Adult ₹150, Child ₹75; ₹188 combo includes Botanical Garden & Waterfall; shuttle from India Hotel."
  },
  {
    "id": "tiffin_top",
    "name": "Tiffin Top (Dorothy's Seat)",
    "cat": "Trek",
    "zone": "Ayarpatta",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "8:00 AM–5:30 PM daily",
    "cost": 50,
    "phone": "",
    "address": "Ayarpatta Hill (4 km from Mallital)",
    "status": "Verified",
    "famous": "Activities: 1.5 km scenic oak-deodar trek, stone picnic terrace overlooking Nainital bowl & Himalayas, hot Maggi/tea stalls at ridge.",
    "notes": "₹50 Forest Dept fee; ~1.5 km uphill walk via Sherwood College; skip Bara Pathar mule route."
  },
  {
    "id": "naina_peak",
    "name": "Naina Peak (Cheena Peak)",
    "cat": "Trek",
    "zone": "Kilbury Rd",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "6:00 AM–5:00 PM (Weather permitting)",
    "cost": 50,
    "phone": "",
    "address": "Highest point (2,615m), 6 km from Mallital",
    "status": "Verified",
    "famous": "Activities: Highest summit trek in Nainital (2,615m), 360° snow-line panorama (Nanda Devi to Api/Nampa), dense rhododendron forest trail.",
    "notes": "~7.8 km RT (5–5.5 hrs moderate); ₹50 forest fee; no shops at summit—carry 1L water & snacks; closes if black ice."
  },
  {
    "id": "eco_caves",
    "name": "Eco Cave Gardens",
    "cat": "Sightseeing",
    "zone": "Sukhatal",
    "rating": 4,
    "closedDay": "None",
    "hours": "9:30 AM–5:30 PM daily",
    "cost": 60,
    "phone": "05942-236186",
    "address": "Kaladhungi Rd, Sukhatal",
    "status": "Verified",
    "famous": "Activities: Crawling/squeezing through 6 animal-named natural rock caves (Tiger, Panther, Bat, Squirrel, Ape, Porcupine) & terraced gardens.",
    "notes": "6 interconnected animal-shaped rock caves + hanging gardens; Adult ₹60, Child ₹25, Camera ₹25."
  },
  {
    "id": "pangot",
    "name": "Pangot & Kilbury Forest Drive",
    "cat": "Nature",
    "zone": "Pangot",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "Daylight hours (Best 7:00 AM–4:00 PM)",
    "cost": 250,
    "phone": "",
    "address": "15 km via Kilbury Rd, Nainital",
    "status": "Verified",
    "famous": "Activities: Winter snow-play spots, Himalayan birdwatching (Khalij pheasant, woodpeckers, thrushes) & village Pahadi chai/Maggi.",
    "notes": "Prime winter snow & Himalayan birding drive (250+ species); verify Kilbury Rd snow clearance with cab driver."
  },
  {
    "id": "kainchi_dham",
    "name": "Shree Kainchi Dham Ashram",
    "cat": "Temple",
    "zone": "Bhowali Rd",
    "rating": 4.9,
    "closedDay": "None",
    "hours": "6:30 AM–6:00 PM daily",
    "cost": 0,
    "phone": "05942-220056",
    "address": "NH-109, 17 km from Nainital",
    "status": "Verified",
    "famous": "Highlights: Peaceful morning darshan by the Kosi-tributary stream, Hanuman & Neem Karoli Baba mandir, warm prasad & riverside reflection.",
    "notes": "Founded 1964 by Neem Karoli Baba; reach by 7:00 AM to beat massive highway queues; no photography inside."
  },
  {
    "id": "bhimtal",
    "name": "Bhimtal Lake & Island Aquarium",
    "cat": "Nature",
    "zone": "Bhimtal",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "9:00 AM–6:00 PM daily",
    "cost": 150,
    "phone": "",
    "address": "22 km from Nainital (1,370m)",
    "status": "Verified",
    "famous": "Activities: Boat ride to the central Lake Island Aquarium, kayaking/zorbing, sunny lakeside walk & 17th-century Bhimeshwar Mahadev temple.",
    "notes": "Larger & warmer than Naini Lake; boating ₹200–₹300/boat; easy parking on Day 4 return loop."
  },
  {
    "id": "himalaya_darshan",
    "name": "Himalaya Darshan Point",
    "cat": "Sightseeing",
    "zone": "Kilbury Rd",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "6:00 AM–5:30 PM daily",
    "cost": 0,
    "phone": "",
    "address": "Kilbury Rd (4 km above Mallital)",
    "status": "Verified",
    "famous": "Activities: High-powered telescope peak spotting (Nanda Devi, Kamet, Trishul), snow-valley photography & roadside masala chai.",
    "notes": "Drive-up viewpoint with telescopes (₹50 optional) overlooking Nanda Devi & Trishul peaks."
  },
  {
    "id": "camels_back",
    "name": "Camel's Back / Kilbury Ridge Walk",
    "cat": "Trek",
    "zone": "Kilbury Rd",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "Daylight hours",
    "cost": 0,
    "phone": "",
    "address": "Kilbury Forest Stretch, Nainital",
    "status": "Verified",
    "famous": "Activities: Quiet cedar & oak pine-needle trail walk, misty valley viewpoints & winter birding away from Mall Road crowds.",
    "notes": "Quiet cedar & oak ridge walk near Himalaya Darshan; zero entry fee."
  },
  {
    "id": "hanuman_garhi",
    "name": "Shree Sankat Mochan Hanuman Garhi",
    "cat": "Temple",
    "zone": "Tallital",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "5:00 AM–8:00 PM daily",
    "cost": 0,
    "phone": "",
    "address": "3.5 km south of Tallital on Haldwani Rd",
    "status": "Verified",
    "famous": "Highlights: Famous winter sunset viewpoint over the Tarai plains, peaceful hilltop Hanuman temple & evening prayer chanting.",
    "notes": "Founded 1952 by Neem Karoli Baba; Nainital's #1 sunset viewpoint overlooking Tarai plains."
  },
  {
    "id": "raj_bhawan",
    "name": "Lok Bhavan (Raj Bhawan) & Golf Course",
    "cat": "Heritage",
    "zone": "Mallital",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "10:00 AM–4:00 PM (Closed state events)",
    "cost": 100,
    "phone": "05942-235147",
    "address": "Ayarpatta / Mallital, Nainital",
    "status": "Verified",
    "famous": "Highlights: Guided heritage tour of 1899 Victorian/Scottish-Gothic Governor's Mansion, 45-acre manicured lawns & historic 18-hole golf course.",
    "notes": "1899 Scottish-Gothic Governor's House + 18-hole golf course; Adult ₹100 (revised Feb 1, 2026); carry Govt ID."
  },
  {
    "id": "tib_eat",
    "name": "Tib Eat (FLAGGED PERMANENTLY CLOSED)",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 4.2,
    "closedDay": "Closed",
    "hours": "Permanently Closed (Google Maps)",
    "cost": 250,
    "phone": "",
    "address": "Mall Rd, Mallital",
    "status": "Closed Alert",
    "famous": "Formerly: Tibetan thukpa & momos — NOW PERMANENTLY CLOSED (use THF Lakehouse, Zooby's, or Tamang Momos instead).",
    "notes": "DO NOT ROUTE! Confirmed Permanently Closed—replaced by THF Lakehouse / Zooby's Kitchen / Tamang Momos."
  },
  {
    "id": "luckies_cafe",
    "name": "Luckies Cafe & Bakery",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "8:30 AM–9:30 PM daily",
    "cost": 350,
    "phone": "+91 99178 88999",
    "address": "Near Ropeway Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Fresh cinnamon rolls, chocolate walnut muffins, cappuccino/hot chocolate, bun omelette & toasted paninis.",
    "notes": "Opens early 8:30 AM right beside Snow View Ropeway; great coffee, muffins & cinnamon rolls."
  },
  {
    "id": "anupam",
    "name": "Anupam Restaurant (Bara Bazar)",
    "cat": "Food",
    "zone": "Bara Bazar",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "11:00 AM–10:00 PM daily",
    "cost": 350,
    "phone": "05942-235325",
    "address": "Bara Bazar, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Authentic Kumaoni Pahadi Thali, Bhatt ki Churkani (black soybean curry), Aloo ke Gutke, Rajma Chawal & Butter Chicken.",
    "notes": "Local favorite for Kumaoni Pahadi thali, bhatt ki churkani & butter chicken."
  },
  {
    "id": "zen_yum_cha",
    "name": "Zen Yum Cha (Bhimtal)",
    "cat": "Food",
    "zone": "Bhimtal",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "12:00 PM–9:30 PM daily",
    "cost": 550,
    "phone": "+91 74550 85588",
    "address": "Mehragaon, Bhimtal Rd",
    "status": "Conflict Flagged",
    "famous": "Famous Menu: Handcrafted crystal dim sum, spicy chicken/veg ramen bowls, bao buns, Thai green curry & jasmine tea.",
    "notes": "Great dim sum & ramen, but opens 12:00 PM—too late if exiting Bhimtal by 12 PM for Dehradun."
  },
  {
    "id": "iheart_cafe",
    "name": "iHeart Cafe Himalayas (Bhimtal)",
    "cat": "Cafe",
    "zone": "Bhimtal",
    "rating": 4.6,
    "closedDay": "Wed",
    "hours": "Thu–Tue 7:00 AM–8:00 PM (Closed Wednesdays)",
    "cost": 600,
    "phone": "+91 87624 36640",
    "address": "Mehragaon, Bhimtal",
    "status": "Verified",
    "famous": "Famous Menu: Fluffy blueberry/banana buttermilk pancakes, wood-fired thin-crust pizzas, Himalayan pour-over coffee, shakshuka & brownies.",
    "notes": "CLOSED WEDNESDAYS! Safe & open from 7:00 AM on Thu Jan 7; famous pancakes, woodfired pizza & coffee."
  },
  {
    "id": "naukuchiatal",
    "name": "Naukuchiatal (Nine-Cornered Lake)",
    "cat": "Nature",
    "zone": "Naukuchiatal",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "8:00 AM–6:00 PM daily",
    "cost": 150,
    "phone": "",
    "address": "26 km from Nainital (4 km past Bhimtal)",
    "status": "Verified",
    "famous": "Activities: Quiet kayaking & shikara/rowboating across 9 scenic lake corners, lotus-spot shoreline walk & paragliding landing views.",
    "notes": "Deepest lake in region (175 ft); quiet kayaking & rowing; optional Day 4 swap for Bhimtal."
  },
  {
    "id": "sattal",
    "name": "Sattal (Seven Interconnected Lakes)",
    "cat": "Nature",
    "zone": "Sattal",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "9:00 AM–5:00 PM daily",
    "cost": 200,
    "phone": "",
    "address": "23 km from Nainital via Mehragaon",
    "status": "Verified",
    "famous": "Activities: Kayaking & rowing across forest-ringed freshwater lakes (Garud Tal, Panna Tal, Ram Tal), birding & riverside Maggi stalls.",
    "notes": "Pristine forest-ringed freshwater lakes; great birding & kayaking; exit narrow forest road before dark."
  },
  {
    "id": "sariyatal",
    "name": "Sariyatal & Himalayan Botanical Garden",
    "cat": "Nature",
    "zone": "Kaladhungi Rd",
    "rating": 4.3,
    "closedDay": "Thu",
    "hours": "10:00 AM–4:30 PM (Closed Thursdays)",
    "cost": 50,
    "phone": "05942-237927",
    "address": "5 km down Kaladhungi Rd",
    "status": "Verified",
    "famous": "Activities: Himalayan Botanical Garden geodesic dome, fernery & orchidarium, butterfly conservatory & serene artificial lake walk.",
    "notes": "CLOSED THURSDAYS! Safe on Wed Snow Backup; ₹50 entry; butterfly park, orchidarium & geodesic dome."
  },
  {
    "id": "st_john",
    "name": "St. John in the Wilderness Church",
    "cat": "Heritage",
    "zone": "Sukhatal",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "7:00 AM–6:00 PM daily",
    "cost": 0,
    "phone": "",
    "address": "Sherwani / Sukhatal, Mallital",
    "status": "Verified",
    "famous": "Highlights: 1846 Neo-Gothic stone church, Belgian stained-glass windows, 1880 landslide memorial brass plaque & quiet deodar woods.",
    "notes": "1846 Neo-Gothic stone church inside tall deodar forest; free entry; peaceful 30-min stop."
  },
  {
    "id": "sonam_momos",
    "name": "Sonam Fast Food (Tibetan Market)",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 3.9,
    "closedDay": "None",
    "hours": "11:00 AM–8:00 PM daily",
    "cost": 150,
    "phone": "",
    "address": "Tibetan Market, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Steaming mutton momos, veg cabbage-paneer momos, housemade hand-pulled chowmein & fiery red chilli chutney.",
    "notes": "Iconic cash-only window stall for mutton/veg momos & housemade noodles; long queues in evening."
  },
  {
    "id": "tamang_momos",
    "name": "Tamang Momos Fast Food",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "12:00 PM–8:30 PM (Call ahead)",
    "cost": 160,
    "phone": "+91 80065 92254",
    "address": "Behind Tibetan Market / Thandi Sadak",
    "status": "Verify by Phone",
    "famous": "Famous Menu: Juicy steamed mutton momos, crispy fried veg/chicken momos, hot clear soup & signature garlic-chilli dip.",
    "notes": "Locals' #1 pick for juicy steamed mutton momos & spicy chutney; call +91 80065 92254 to confirm winter hours."
  },
  {
    "id": "sakleys",
    "name": "The Sakley's Restaurant & Pastry Shop",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 4.2,
    "closedDay": "None",
    "hours": "10:00 AM–10:00 PM daily",
    "cost": 450,
    "phone": "+91 98999 96737",
    "address": "Poplar Estate, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Est. 1944 classic carrot cake, pineapple cream square, chicken stroganoff, wood-fired pizza & thick hot chocolate.",
    "notes": "Est. 1944 Swiss-confectionery vibe; famous carrot cake, pineapple square & hot chocolate."
  },
  {
    "id": "thf_lakehouse",
    "name": "The Hazelnut Factory (THF Lakehouse)",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "8:30 AM–11:30 PM daily",
    "cost": 450,
    "phone": "+91 63905 00600",
    "address": "Bank House, Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Artisanal hazelnut cappuccino, Turkish pistachio baklava, Nutella croissants, Neapolitan pizzas, risotto & warm millet bowls.",
    "notes": "Warm lake-facing indoor seating open late; specialty coffee, baklava, croissants, pizza & bowls."
  },
  {
    "id": "cafe_chica",
    "name": "Cafe Chica (Abbotsford Heritage)",
    "cat": "Cafe",
    "zone": "Prasada Bhawan",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "11:00 AM–3:00 PM (Mon–Fri) / 3:30 PM (Wknd)",
    "cost": 600,
    "phone": "05942-236188",
    "address": "Prasada Bhawan, Oak Park, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Grilled lamb/chicken steaks, pesto gnocchi, mushroom quiche, seasonal garden salads, apple pie & ginger honey tea.",
    "notes": "1876 colonial bungalow garden; strict 3:00 PM weekday lunch cutoff; call 05942-236188 to book."
  },
  {
    "id": "zoobys",
    "name": "Zooby's Kitchen",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "12:00 PM–11:00 PM daily",
    "cost": 450,
    "phone": "+91 89586 07050",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Hyderabadi chicken/mutton biryani, double-egg chicken kathi rolls, butter chicken, mutton rogan josh & tandoori platters.",
    "notes": "Crowd-favorite Mughlai, chicken rolls, biryani & North Indian mains; reliable indoor winter dinner."
  },
  {
    "id": "machan",
    "name": "Machan Restaurant",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 4.1,
    "closedDay": "None",
    "hours": "10:00 AM–10:00 PM daily",
    "cost": 425,
    "phone": "05942-237672",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Tandoori chicken tikka, dal makhani with garlic naan, chilli chicken dry, hakka noodles & lake-view sizzlers.",
    "notes": "Lake-view first-floor dining room; good tandoori & Chinese; also has a Bhimtal branch."
  },
  {
    "id": "chocolate_room",
    "name": "The Chocolate Room (Mall Rd)",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 4.2,
    "closedDay": "None",
    "hours": "10:00 AM–10:00 PM daily",
    "cost": 400,
    "phone": "",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Italian thick hot chocolate, Belgian chocolate fondue platter for 4, brownie sundaes, Nutella waffles & choco-shakes.",
    "notes": "Cozy dark-interior chocolate bar; hot chocolate, fondue for 4 & waffles on freezing nights."
  },
  {
    "id": "bakers_hut",
    "name": "Baker's Hut (FLAGGED PERMANENTLY CLOSED)",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 3.9,
    "closedDay": "Closed",
    "hours": "Permanently Closed (Wanderlog)",
    "cost": 300,
    "phone": "",
    "address": "The Pavilion, High Court Rd",
    "status": "Closed Alert",
    "famous": "Formerly: Hillside bakery — NOW PERMANENTLY CLOSED (visit THF Lakehouse, Sakley's, or Luckies instead).",
    "notes": "DO NOT WALK UPHILL! Standalone cafe confirmed Permanently Closed."
  },
  {
    "id": "simz_cafe",
    "name": "Simz Cafe (Thandi Sadak)",
    "cat": "Cafe",
    "zone": "Tallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "9:30 AM–9:00 PM daily",
    "cost": 250,
    "phone": "+91 86506 99000",
    "address": "156 Anand Complex, Thandi Rd, Tallital",
    "status": "Verified",
    "famous": "Famous Menu: Homemade walnut/apple pie, masala Maggi, grilled cheese sandwiches, freshly brewed adrak chai & filter coffee.",
    "notes": "Tiny 4-table lake-facing wooden cafe with books & walnut pastry; call ahead for 4 cousins."
  },
  {
    "id": "cafe_lakeside",
    "name": "Café LakeSide",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 4.5,
    "closedDay": "None",
    "hours": "9:00 AM–10:30 PM daily",
    "cost": 450,
    "phone": "",
    "address": "Mall Rd Waterfront, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Lake-terrace wood-fired thin-crust pizza, creamy Alfredo/arrabbiata pasta, Oreo/KitKat shakes & cheesy garlic bread.",
    "notes": "Prime lakefront terrace seating (10–20 min wait); thin-crust pizzas, pasta & shakes."
  },
  {
    "id": "firangi_cafe",
    "name": "The Firangi Cafe (Do Gaon)",
    "cat": "Cafe",
    "zone": "Highway",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "7:00 AM–11:00 PM daily",
    "cost": 350,
    "phone": "+91 84459 14662",
    "address": "Do Gaon, Haldwani–Nainital Rd",
    "status": "Verified",
    "famous": "Famous Menu: Highway bun-maska & kullad chai, aloo/paneer parathas, peri-peri fries, cold coffee & valley-view breakfast platters.",
    "notes": "Spacious valley-view highway stop on Day 1 ascent or Day 4 return."
  },
  {
    "id": "rosies_cafe",
    "name": "Rosie's Cafe (Mangoli)",
    "cat": "Cafe",
    "zone": "Kaladhungi Rd",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "9:00 AM–9:00 PM daily",
    "cost": 400,
    "phone": "05942-297199",
    "address": "Mangoli, Kaladhungi–Nainital Rd",
    "status": "Verified",
    "famous": "Famous Menu: Hand-tossed Neapolitan margherita/pepperoni pizza, hot chocolate, freshly baked scones & mushroom toast.",
    "notes": "Cozy hillside cafe ~12 km below town on Kaladhungi approach; Neapolitan pizza & hot chocolate."
  },
  {
    "id": "thandi_sadak",
    "name": "Thandi Sadak Lakeside Walk",
    "cat": "Walk",
    "zone": "Tallital",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "24h Pedestrian Only",
    "cost": 0,
    "phone": "",
    "address": "Ayarpatta–Tallital Lake Shore",
    "status": "Verified",
    "famous": "Activities: Vehicle-free pine-shaded lakeside walk across from Mall Road, Pashan Devi lakeside cave temple & quiet sunset benches.",
    "notes": "Vehicle-free shaded pine walkway past Pashan Devi Mandir; wear gloves in winter afternoon shade."
  },
  {
    "id": "tibetan_market",
    "name": "Tibetan (Bhotia) Market",
    "cat": "Market",
    "zone": "Mallital",
    "rating": 4.2,
    "closedDay": "None",
    "hours": "9:00 AM–9:00 PM daily",
    "cost": 250,
    "phone": "",
    "address": "Beside Naina Devi Temple, Mallital",
    "status": "Verified",
    "famous": "Shopping & Street Food: Woollen shawls, winter puffer jackets, Tibetan prayer flags, handmade scarves, hot momos & thukpa stalls.",
    "notes": "Winter jackets, woolens, shawls, Tibetan prayer flags & street momos; bargain politely."
  },
  {
    "id": "bara_bazar",
    "name": "Bara Bazar (Old Nainital Market)",
    "cat": "Market",
    "zone": "Mallital",
    "rating": 4.3,
    "closedDay": "Sun",
    "hours": "10:00 AM–8:00 PM (Closed Sundays)",
    "cost": 250,
    "phone": "",
    "address": "Mallital, Nainital",
    "status": "Verified",
    "famous": "Famous Buys & Food: Handmade decorative Nainital wax candles, Kumaoni Bal Mithai & Singori sweets, pahadi spices & local dhabas.",
    "notes": "Oldest shopping lane; buy handmade Nainital candles & fresh Bal Mithai; safe on Mon–Thu."
  },
  {
    "id": "giannis_mall",
    "name": "Gianni's Pure Veg",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "9:00 AM–4:30 PM & 6:30 PM–10:00 PM",
    "cost": 325,
    "phone": "+91 94120 85857",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: 100% pure-veg North Indian thali, paneer butter masala, kadai paneer, South Indian dosas & Jain (no onion/garlic) meals.",
    "notes": "100% pure-veg; Jain/no-onion-garlic available; note 4:30–6:30 PM afternoon break."
  },
  {
    "id": "embassy_mall",
    "name": "Embassy Restaurant",
    "cat": "Food",
    "zone": "Mallital",
    "rating": 3.9,
    "closedDay": "None",
    "hours": "9:00 AM–11:00 PM daily",
    "cost": 375,
    "phone": "05942-235597",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Est. 1964 classic masala dosa, butter chicken, veg/chicken sizzlers, hot tomato soup & late-night Indian/Chinese combos.",
    "notes": "Est. 1964 casual multi-cuisine diner; reliable late-night backup open till 11 PM."
  },
  {
    "id": "lake_hill_naukuchia",
    "name": "The Lake Hill Restaurant Cafe",
    "cat": "Food",
    "zone": "Naukuchiatal",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "10:00 AM–10:00 PM daily",
    "cost": 525,
    "phone": "+91 97199 17144",
    "address": "Siloti Pant, Naukuchiatal",
    "status": "Verified",
    "famous": "Famous Menu: Farm-fresh wood-fired pizzas, club sandwiches, honey-chilli potato, North Indian curries & lakeside masala tea.",
    "notes": "Lakeside cafe with parking near Naukuchiatal boat stand; pizza, sandwiches & Indian mains."
  },
  {
    "id": "beracah_kitchen",
    "name": "BERACAH KITCHEN (Bhimtal)",
    "cat": "Food",
    "zone": "Bhimtal",
    "rating": 4.7,
    "closedDay": "Sun",
    "hours": "11:00 AM–8:00 PM (Closed Sundays)",
    "cost": 300,
    "phone": "+91 95687 98098",
    "address": "Gorakhpur Chauraha, Bhimtal",
    "status": "Verified",
    "famous": "Famous Menu: Juicy steamed chicken/veg momos, Tibetan thukpa noodle soup, crispy double-egg rolls & chilli garlic chowmein.",
    "notes": "4.7★ owner-run kitchen; standout chicken momos, egg rolls & thukpa; great Day 4 budget lunch."
  },
  {
    "id": "lands_end",
    "name": "Land's End Cliff Overlook",
    "cat": "Sightseeing",
    "zone": "Ayarpatta",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "6:00 AM–5:15 PM daily",
    "cost": 0,
    "phone": "",
    "address": "1 km walk uphill from Bara Pathar",
    "status": "Verified",
    "famous": "Activities: Dramatic sheer 2,118m cliff edge photos overlooking emerald Khurpatal Lake, terraced farms & pine-ridge sunset.",
    "notes": "Sheer 2,118m cliff overlooking Khurpatal Lake & terraced valleys; free entry."
  },
  {
    "id": "ghorakhal_temple",
    "name": "Golu Devta Temple (Bell Temple)",
    "cat": "Temple",
    "zone": "Bhowali Rd",
    "rating": 4.8,
    "closedDay": "None",
    "hours": "7:00 AM–9:00 PM daily",
    "cost": 0,
    "phone": "+91 81267 26834",
    "address": "Ghorakhal (4 km from Bhowali)",
    "status": "Verified",
    "famous": "Highlights: Kumaoni God of Justice shrine—write wish petitions on stamp paper & tie brass bells alongside thousands hanging overhead.",
    "notes": "Kumaoni God of Justice temple draped in thousands of brass bells; 15 min off Day 4 route."
  },
  {
    "id": "butterfly_bhimtal",
    "name": "Butterfly Research Centre",
    "cat": "Sightseeing",
    "zone": "Bhimtal",
    "rating": 4.6,
    "closedDay": "Sun",
    "hours": "10:00 AM–5:00 PM (Call ahead)",
    "cost": 150,
    "phone": "+91 89388 96403",
    "address": "June Estate, Bhimtal",
    "status": "Verified",
    "famous": "Highlights: Private heritage Smetacek museum housing 3,500+ Himalayan butterflies & giant moths, guided nature stories & garden.",
    "notes": "3,500+ preserved Himalayan butterfly & moth specimens in Smetacek bungalow; call before visiting."
  },
  {
    "id": "mukteshwar",
    "name": "Mukteshwar & Chauli Ki Jali (Day Swap)",
    "cat": "Sightseeing",
    "zone": "Mukteshwar",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "Sunrise–Sunset (50 km / 2h each way)",
    "cost": 0,
    "phone": "",
    "address": "Mukteshwar Dham, 50 km from Nainital",
    "status": "Verified",
    "famous": "Activities: Chauli Ki Jali overhanging cliff walk, rock-climbing/rappelling, 350-year-old Mukteshwar Mahadev Temple & orchard jam tasting.",
    "notes": "Overhanging 2,286m cliff overlook; full-day swap only if skies are clear; avoid if icy/foggy."
  },
  {
    "id": "tibetan_monastery",
    "name": "Nyingmapa Buddhist Monastery",
    "cat": "Temple",
    "zone": "Mallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "7:00 AM–6:30 PM daily",
    "cost": 0,
    "phone": "05942-238718",
    "address": "Sukh Niwas, Mallital",
    "status": "Verified",
    "famous": "Highlights: Spinning brass Tibetan prayer wheels, vibrant thangka murals, butter lamps & quiet meditation hall steps from Mall Road.",
    "notes": "Hidden peaceful Tibetan monastery with prayer wheels steps away from Mall Road."
  },
  {
    "id": "lovers_point",
    "name": "Lover's Point & Suicide Point",
    "cat": "Sightseeing",
    "zone": "Ayarpatta",
    "rating": 4,
    "closedDay": "None",
    "hours": "6:00 AM–5:00 PM daily",
    "cost": 0,
    "phone": "",
    "address": "Bara Pathar, Nainital",
    "status": "Verified",
    "famous": "Activities: Quick rocky gorge photo stop on the Bara Pathar cab loop overlooking deep valleys & horse-trail ridges.",
    "notes": "Quick 15-min roadside valley photo stop on Day 2 Eco Cave / Himalaya Darshan cab loop."
  },
  {
    "id": "woodland_waterfall",
    "name": "Woodland Waterfall",
    "cat": "Nature",
    "zone": "Kaladhungi Rd",
    "rating": 4,
    "closedDay": "None",
    "hours": "10:00 AM–4:30 PM (Last entry 4 PM)",
    "cost": 50,
    "phone": "05942-237927",
    "address": "SH-41, 1 km past Sariyatal",
    "status": "Verified",
    "famous": "Activities: Short forest stone-step trail to cascading winter waterfall, suspension footbridge photos & hot roadside corn/tea.",
    "notes": "₹50 entry (included in ₹188 Zoo+Botanical+Waterfall combo); pair with Sariyatal on Day 3 Snow Backup."
  },
  {
    "id": "bd_pandey_hospital",
    "name": "B.D. Pandey District Hospital (24h)",
    "cat": "Essential",
    "zone": "Mallital",
    "rating": 3.5,
    "closedDay": "None",
    "hours": "Open 24 Hours",
    "cost": 0,
    "phone": "05942-235012",
    "address": "Pichari Bazar, Mallital",
    "status": "Verified",
    "famous": "Services: 24/7 emergency casualty ward, doctor on duty & national ambulance dispatch (dial 108).",
    "notes": "Primary 24/7 govt emergency hospital in town; national ambulance 108 / police 112."
  },
  {
    "id": "kumaun_medical",
    "name": "Kumaun Medical Store (Mallital)",
    "cat": "Essential",
    "zone": "Mallital",
    "rating": 4.9,
    "closedDay": "None",
    "hours": "9:00 AM–10:30 PM daily",
    "cost": 0,
    "phone": "+91 79069 74617",
    "address": "Near Indian Bank, Mallital",
    "status": "Verified",
    "famous": "Essentials: Motion-sickness tablets (Avomine), cold/fever meds, thermal heat patches, lip balm & first-aid supplies.",
    "notes": "Top-rated Mallital chemist for cold/flu meds, Avomine & bandages before 10 PM."
  },
  {
    "id": "fuel_tallital",
    "name": "IndianOil Tallital & HPCL Bhowali",
    "cat": "Essential",
    "zone": "Tallital",
    "rating": 4,
    "closedDay": "None",
    "hours": "Tallital 6 AM–10 PM | Bhowali 5 AM–11 PM",
    "cost": 0,
    "phone": "+91 87556 45587",
    "address": "Thandi Sarak, Tallital / Almora Rd, Bhowali",
    "status": "Verified",
    "famous": "Services: Petrol/diesel top-up & tire pressure check before climbing Kilbury Rd or leaving for Dehradun.",
    "notes": "Refuel evening prior or at 5 AM-open HPCL Bhowali on Day 4 Kainchi Dham exit."
  },
  {
    "id": "atm_sbi_mallital",
    "name": "SBI & Nainital Bank ATMs (Mall Rd)",
    "cat": "Essential",
    "zone": "Mallital",
    "rating": 4.4,
    "closedDay": "None",
    "hours": "ATMs 24h | Bank 10 AM–4 PM",
    "cost": 0,
    "phone": "05942-235087",
    "address": "Hanning The Mall, Mallital",
    "status": "Verified",
    "famous": "Tip: Keep ₹100/₹500 cash notes handy for rowboats, Ropeway tickets, forest gates & Tibetan Market momo stalls.",
    "notes": "Withdraw ₹2,000/pp small cash notes for rowboats, Ropeway, forest gates & momo stalls."
  },
  {
    "id": "taxi_tallital",
    "name": "Tallital Taxi Stand & Cab Union (24h)",
    "cat": "Essential",
    "zone": "Tallital",
    "rating": 4.9,
    "closedDay": "None",
    "hours": "Open 24 Hours",
    "cost": 0,
    "phone": "+91 70881 56706",
    "address": "Near Bus Stand, Tallital",
    "status": "Verified",
    "famous": "Services: Fixed-rate local sightseeing loops (₹1,800–₹2,500), Bhimtal-Sattal Lake Tour (₹3,000–₹3,800) & snow-chain SUVs.",
    "notes": "Day 2 local loop ₹1,800–₹2,500; Lake Tour ₹3,000–₹3,800; Dehradun SUV ₹9,000–₹11,000."
  },
  {
    "id": "stay_classic",
    "name": "Stay Zone: Flat Mall Rd (Classic The Mall)",
    "cat": "Stay",
    "zone": "Mallital",
    "rating": 4.1,
    "closedDay": "None",
    "hours": "24h Front Desk (Check-in 2 PM)",
    "cost": 0,
    "phone": "05942-235173",
    "address": "Lakefront Mall Rd, Nainital",
    "status": "Verified",
    "famous": "Stay Perks: Zero steep walking climb, steps from Naini Lake, THF & Zooby's; confirm room heater & parking pass.",
    "notes": "Zero uphill climb; inspect window seals & test room heater immediately on check-in."
  },
  {
    "id": "stay_shervani",
    "name": "Stay Zone: Mallital Hills (Shervani / Naini Retreat)",
    "cat": "Stay",
    "zone": "Ayarpatta",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "24h Front Desk (Check-in 2 PM)",
    "cost": 0,
    "phone": "+91 95550 88000",
    "address": "Ayarpatta Slopes, Mallital",
    "status": "Verified",
    "famous": "Stay Perks: Quiet colonial-style hilltop gardens, fireplace/bonfire evenings & private parking above Mall Road.",
    "notes": "Walkable to Naina Devi & Tibetan Market; confirm private parking & 6 PM Mall Rd gate access."
  },
  {
    "id": "stay_fern_bhimtal",
    "name": "Stay Zone: Bhimtal Belt (The Fern Hillside)",
    "cat": "Stay",
    "zone": "Bhimtal",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "24h Front Desk (Check-in 2 PM)",
    "cost": 0,
    "phone": "+91 94103 47008",
    "address": "June Estate, Bhimtal",
    "status": "Verified",
    "famous": "Stay Perks: Slightly warmer winter microclimate, spacious rooms, easy SUV parking & zero Mall Road vehicle bans.",
    "notes": "Warmer & easier parking; smart backup if snow blocks high-altitude Nainital roads."
  },
  {
    "id": "paragliding_bhimtal",
    "name": "Bhimtal / Naukuchiatal Tandem Paragliding",
    "cat": "Experience",
    "zone": "Naukuchiatal",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "9:00 AM–6:00 PM (Wind permitting)",
    "cost": 2000,
    "phone": "+91 97191 52717",
    "address": "Jungaliya Gaon Rd, Bhimtal",
    "status": "Verified",
    "famous": "Activities: Certified pilot tandem flight gliding over Naukuchiatal & Bhimtal lakes (Medium Fly 4–10 min, GoPro option extra).",
    "notes": "Medium Fly (4–10 min) from ₹2,000/pp; closed-toe sports shoes & helmet mandatory."
  },
  {
    "id": "aries_observatory",
    "name": "ARIES Observatory Stargazing (Manora Peak)",
    "cat": "Experience",
    "zone": "Manora Peak",
    "rating": 4.7,
    "closedDay": "None",
    "hours": "Night Stargazing 6:00–7:30 PM (Entry closes 6:45 PM)",
    "cost": 0,
    "phone": "05942-270700",
    "address": "Manora Peak, 9 km from Bus Stand",
    "status": "Book by Dec 27",
    "famous": "Activities: 100% FREE guided live viewing of Jupiter, Saturn, craters of the Moon & nebulae through a 14-inch telescope.",
    "notes": "100% FREE 14-inch telescope public stargazing! MUST apply online at aries.res.in ≥1 week ahead (by Dec 27)."
  },
  {
    "id": "boathouse_club",
    "name": "Boat House Club (Est. 1890)",
    "cat": "Heritage",
    "zone": "Mallital",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "10:00 AM–9:30 PM daily",
    "cost": 300,
    "phone": "05942-236378",
    "address": "G.B. Pant Marg, Mallital",
    "status": "Verified",
    "famous": "Highlights & Menu: Est. 1890 lakeside wooden verandah, colonial billiard room, yachting view, hot tomato soup & club sandwiches.",
    "notes": "1890 lakeside yacht club; non-members pay ~₹300 guest entry for lake-deck dining; call ahead."
  },
  {
    "id": "khurpatal",
    "name": "Khurpatal Lake Viewpoint",
    "cat": "Nature",
    "zone": "Kaladhungi Rd",
    "rating": 4.3,
    "closedDay": "None",
    "hours": "24h Roadside Overlook",
    "cost": 0,
    "phone": "",
    "address": "10 km down Kaladhungi Rd",
    "status": "Verified",
    "famous": "Activities: Panoramic roadside photo stop of the deep emerald lake surrounded by stepped green farm terraces.",
    "notes": "Emerald trowel-shaped lake framed by stepped vegetable farms; pair with Sariyatal."
  },
  {
    "id": "bhowali_market",
    "name": "Bhowali Fruit & Preserves Market",
    "cat": "Market",
    "zone": "Bhowali Rd",
    "rating": 4.1,
    "closedDay": "None",
    "hours": "8:00 AM–8:00 PM daily",
    "cost": 200,
    "phone": "",
    "address": "NH-109, Bhowali (11 km from Nainital)",
    "status": "Verified",
    "famous": "Famous Buys: Buransh (rhododendron) floral squash, homemade apricot/plum jams, mountain forest honey, kafal & walnuts.",
    "notes": "In January buy Buransh (rhododendron) squash, apricot jam, honey & walnuts on Day 4 pass."
  },
  {
    "id": "eeja_pangot",
    "name": "Eeja Cafe (Pangot Market)",
    "cat": "Cafe",
    "zone": "Pangot",
    "rating": 4.6,
    "closedDay": "None",
    "hours": "8:00 AM–9:00 PM daily",
    "cost": 200,
    "phone": "+91 76182 32400",
    "address": "Main Market, Pangot",
    "status": "Verified",
    "famous": "Famous Menu: Piping hot Pahadi rajma-chawal, steamed momos, masala Maggi, bun omelette & fresh ginger-lemon-honey tea.",
    "notes": "#1-rated sibling-run Pangot cafe; hot Pahadi meals, momos & ginger tea; call to check road snow."
  },
  {
    "id": "kilbury_sanctuary",
    "name": "Kilbury & Pangot Bird Sanctuary",
    "cat": "Trek",
    "zone": "Kilbury Rd",
    "rating": 4.2,
    "closedDay": "None",
    "hours": "6:00 AM–5:00 PM daily",
    "cost": 50,
    "phone": "",
    "address": "11 km along Kilbury Forest Rd",
    "status": "Verified",
    "famous": "Activities: Forest trail walk through 2,528m oak-rhododendron canopy spotting Himalayan magpies, jays & snow-dusted ridges.",
    "notes": "2,528m oak-rhododendron reserve; winter Himalayan migrants; ₹50/pp forest checkpoint fee."
  },
  {
    "id": "cafe_de_mall",
    "name": "Cafe de Mall",
    "cat": "Cafe",
    "zone": "Mallital",
    "rating": 3.6,
    "closedDay": "None",
    "hours": "9:00 AM–11:00 PM daily",
    "cost": 200,
    "phone": "05942-235527",
    "address": "Mall Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Budget lakeside espresso, cold coffee, veg sandwiches, fries & quick Maggi snacks.",
    "notes": "Budget lakeside coffee/snack spot (~₹400 for 2); mixed reviews—prefer THF or Cafe LakeSide."
  },
  {
    "id": "pahari_store_candles",
    "name": "The Pahari Store & Budhlakoti Candles",
    "cat": "Market",
    "zone": "Mallital",
    "rating": 4.9,
    "closedDay": "None",
    "hours": "10:00 AM–8:30 PM daily",
    "cost": 300,
    "phone": "+91 94113 90036",
    "address": "Capitol Cinema Bldg, The Flats, Mallital",
    "status": "Verified",
    "famous": "Famous Buys: Artisan pine-scented & fruit-shaped Nainital wax candles, Kumaoni hemp bags, organic rhododendron tea & woolens.",
    "notes": "4.9★ Himalayan gift & artisan wax candle store; Budhlakoti Candles on High Ct Rd for wholesale wax."
  },
  {
    "id": "mamus_sweets",
    "name": "Mamu's Naini Sweet House",
    "cat": "Food",
    "zone": "Bara Bazar",
    "rating": 4.2,
    "closedDay": "None",
    "hours": "9:00 AM–10:00 PM daily",
    "cost": 200,
    "phone": "+91 91492 30257",
    "address": "189 Bara Bazar, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Roasted khoya Bal Mithai (coated in white sugar balls), leaf-wrapped Singori, Chocolate Barfi & hot jalebi.",
    "notes": "Fresh Kumaoni Bal Mithai, Singori & Chocolate Barfi boxes to pack for Dehradun return."
  },
  {
    "id": "shiva_restaurant",
    "name": "Shiva Restaurant (Estd. 1978, Pure Veg)",
    "cat": "Food",
    "zone": "Bara Bazar",
    "rating": 4.1,
    "closedDay": "None",
    "hours": "9:00 AM–11:00 PM daily",
    "cost": 400,
    "phone": "",
    "address": "35 Bara Bazar Rd, Mallital",
    "status": "Verified",
    "famous": "Famous Menu: Est. 1978 pure-veg Kumaoni Thali, kadai paneer, dal tadka, fresh tandoori rotis & stuffed parathas.",
    "notes": "Est. 1978 pure-veg institution open continuously 9 AM–11 PM; hearty veg Kumaoni Thali."
  }
];

  const LOGISTICS_STOPS = [
  {
    "id": "dehradun_drive",
    "name": "Dehradun to Nainital Cab Drive",
    "cat": "Essential",
    "zone": "Highway",
    "rating": null,
    "closedDay": "None",
    "hours": "06:30 AM–02:00 PM (~7.5 hrs via Haridwar–Kashipur–Kaladhungi/Haldwani)",
    "cost": 0,
    "phone": "+91 70881 56706",
    "address": "Dehradun → Nainital (~295 km)",
    "status": "Verified",
    "famous": "Route Stops: Breakfast halt near Kashipur/Kaladhungi or The Firangi Cafe (Do Gaon) before the final hill climb.",
    "notes": "Leave 6:30 AM sharp to beat Haldwani traffic & Mall Rd 6 PM entry ban; confirm ₹300 outside-car entry fee."
  },
  {
    "id": "hotel_base",
    "name": "Hotel Check-In & Heater Check",
    "cat": "Stay",
    "zone": "Mallital",
    "rating": null,
    "closedDay": "None",
    "hours": "02:00 PM Check-In",
    "cost": 0,
    "phone": "+91 95550 88000",
    "address": "Mallital / Ayarpatta Base Hotel",
    "status": "Verified",
    "famous": "Checklist: Test electric room heater, confirm 24h/morning hot-water geyser timing, Wi-Fi & parking slot before 6 PM.",
    "notes": "Confirm room heater, morning geyser timing & breakfast inclusion; park vehicle before 6:00 PM."
  },
  {
    "id": "dehradun_return",
    "name": "Drive Back to Dehradun",
    "cat": "Essential",
    "zone": "Highway",
    "rating": null,
    "closedDay": "None",
    "hours": "12:00 PM–07:30 PM (~7.5 hrs)",
    "cost": 0,
    "phone": "+91 70881 56706",
    "address": "Bhimtal → Haldwani → Haridwar → Dehradun",
    "status": "Verified",
    "famous": "Departure Rule: Exit Bhimtal by 12:00 PM sharp with Bal Mithai & Buransh squash packed to beat highway fog.",
    "notes": "Depart Bhimtal by 12:00 PM sharp (7–8 hr drive) to reach Dehradun before dense winter highway fog."
  }
];

  const PLACE_MAP = Object.create(null);
  [...WIKI_PLACES, ...LOGISTICS_STOPS].forEach((p) => { PLACE_MAP[p.id] = p; });

  const DAY_META = {
  "1": {
    "label": "Day 1",
    "date": "Mon, Jan 4",
    "dow": "Mon",
    "title": "Dehradun Arrival & Naini Lake",
    "subtitle": "Beat 6 PM Mall Rd ban · Boating · Naina Devi · THF Dinner"
  },
  "2": {
    "label": "Day 2",
    "date": "Tue, Jan 5",
    "dow": "Tue",
    "title": "Ropeway, Zoo & ARIES Stargazing",
    "subtitle": "Zoo open on Tue · Bara Bazar Thali · Eco Caves · Telescope"
  },
  "3": {
    "label": "Day 3",
    "date": "Wed, Jan 6",
    "dow": "Wed",
    "title": "Peak Trek or Snow/Fog Backup",
    "subtitle": "Toggle Clear Sky (Naina Peak) vs Snow Backup (Pangot/Sariyatal)"
  },
  "4": {
    "label": "Day 4",
    "date": "Thu, Jan 7",
    "dow": "Thu",
    "title": "Kainchi Dham, Brunch & Return",
    "subtitle": "6:30 AM start · iHeart Cafe open Thu · 12 PM Dehradun exit"
  }
};

  const QUICK_CALLS = [
  {
    "group": "Emergency & Essentials (24h / Late)",
    "items": [
      {
        "name": "B.D. Pandey District Hospital (24h)",
        "phone": "05942-235012",
        "note": "Mallital emergency room (Ambulance: 108)"
      },
      {
        "name": "Kumaun Medical Store (Mallital)",
        "phone": "+91 79069 74617",
        "note": "Open till 10:30 PM · Cold/flu meds & Avomine"
      },
      {
        "name": "Tallital Taxi Stand & Cab Union (24h)",
        "phone": "+91 70881 56706",
        "note": "Local loops & Dehradun SUV quotes"
      },
      {
        "name": "IndianOil Petrol Pump (Tallital)",
        "phone": "+91 87556 45587",
        "note": "6 AM–10 PM · Refuel before Day 4 exit"
      }
    ]
  },
  {
    "group": "Pre-Bookings & Must-Call Cafes",
    "items": [
      {
        "name": "ARIES Observatory (Manora Peak)",
        "phone": "05942-270700",
        "note": "Book online at aries.res.in by Dec 27, 2026!"
      },
      {
        "name": "Cafe Chica (Abbotsford Heritage)",
        "phone": "05942-236188",
        "note": "Reserve Day 3 lunch table (strict 3 PM cutoff)"
      },
      {
        "name": "Tamang Momos (Tibetan Market)",
        "phone": "+91 80065 92254",
        "note": "Confirm winter evening hours"
      },
      {
        "name": "Luckies Cafe & Bakery (Mallital)",
        "phone": "+91 99178 88999",
        "note": "Day 2 9:00 AM breakfast beside Ropeway"
      },
      {
        "name": "Zooby's Kitchen (Mall Road)",
        "phone": "+91 89586 07050",
        "note": "Day 2 dinner table for 4"
      },
      {
        "name": "iHeart Cafe Himalayas (Bhimtal)",
        "phone": "+91 87624 36640",
        "note": "Open Thu Jan 7 from 7 AM (Closed Wed)"
      },
      {
        "name": "Golu Devta Temple (Ghorakhal)",
        "phone": "+91 81267 26834",
        "note": "Optional Day 4 morning darshan check"
      }
    ]
  },
  {
    "group": "Stay Zone Benchmarks",
    "items": [
      {
        "name": "The Naini Retreat (Mallital Hills)",
        "phone": "+91 95550 88000",
        "note": "Ayarpatta / Mallital benchmark"
      },
      {
        "name": "Classic The Mall (Flat Mall Rd)",
        "phone": "05942-235173",
        "note": "Zero-climb lakefront benchmark"
      },
      {
        "name": "The Fern Hillside Resort (Bhimtal)",
        "phone": "+91 94103 47008",
        "note": "Warmer Bhimtal backup zone"
      }
    ]
  }
];

  const BUILTIN_CITY_NAINITAL = {
    id: "nainital",
    name: "Nainital",
    module: "Nainital",
    dates: "Jan 4–7",
    startDate: "2027-01-04",
    endDate: "2027-01-07",
    subtitle: "4 Cousins · Dehradun Loop",
    dayMeta: DAY_META
  };

  const NAINITAL_DEFAULTS = {
  "cousins": [
    "Cousin 1",
    "Cousin 2",
    "Cousin 3",
    "Cousin 4"
  ],
  "day3Mode": "clear",
  "days": {
    "1": [
      {
        "uid": "d1_1",
        "placeId": "dehradun_drive",
        "time": "06:30–14:00",
        "dur": 450,
        "cost": 0,
        "tip": "Leave 6:30 AM sharp to beat Haldwani traffic & Mall Rd 6 PM entry ban; confirm ₹300 outside-car entry fee."
      },
      {
        "uid": "d1_2",
        "placeId": "hotel_base",
        "time": "14:00–15:00",
        "dur": 60,
        "cost": 0,
        "tip": "Confirm room heater, morning geyser timing & breakfast inclusion; park before 6 PM."
      },
      {
        "uid": "d1_3",
        "placeId": "naini_lake",
        "time": "15:15–16:15",
        "dur": 60,
        "cost": 160,
        "tip": "Full-round rowboat ₹420–₹500/boat (~₹125–₹160/pp for 4); confirm winter last-boat time."
      },
      {
        "uid": "d1_4",
        "placeId": "naina_devi",
        "time": "16:25–17:15",
        "dur": 50,
        "cost": 0,
        "tip": "Shakti Peeth at north end of lake; wear thick socks on freezing stone floor."
      },
      {
        "uid": "d1_5",
        "placeId": "mall_road",
        "time": "17:30–18:30",
        "dur": 60,
        "cost": 150,
        "tip": "Hot momos at Tamang/Sonam; woolens & handmade wax candles."
      },
      {
        "uid": "d1_6",
        "placeId": "thf_lakehouse",
        "time": "19:00–20:30",
        "dur": 90,
        "cost": 450,
        "tip": "Replaces permanently closed Tib Eat; open till 11:30 PM; warm lake-view dinner."
      }
    ],
    "2": [
      {
        "uid": "d2_1",
        "placeId": "luckies_cafe",
        "time": "09:00–10:00",
        "dur": 60,
        "cost": 350,
        "tip": "Right next to Ropeway Rd; breakfast & coffee before cable car queue builds."
      },
      {
        "uid": "d2_2",
        "placeId": "snow_view",
        "time": "10:05–11:30",
        "dur": 85,
        "cost": 300,
        "tip": "Official RT ₹300 (up to ₹390 reported May 2026); best Himalayan clarity before noon."
      },
      {
        "uid": "d2_3",
        "placeId": "zoo",
        "time": "12:00–13:45",
        "dur": 105,
        "cost": 150,
        "tip": "CLOSED THURSDAYS (Safe on Tue!); ₹150 adult + shuttle from India Hotel Tallital."
      },
      {
        "uid": "d2_4",
        "placeId": "anupam",
        "time": "14:15–15:30",
        "dur": 75,
        "cost": 350,
        "tip": "Authentic Kumaoni/Pahadi thali & butter chicken in Bara Bazar."
      },
      {
        "uid": "d2_5",
        "placeId": "eco_caves",
        "time": "16:00–17:15",
        "dur": 75,
        "cost": 60,
        "tip": "Interconnected rock caves & hanging gardens; compact 1 hr stop."
      },
      {
        "uid": "d2_6",
        "placeId": "aries_observatory",
        "time": "17:45–19:30",
        "dur": 90,
        "cost": 0,
        "tip": "PRE-BOOK BY DEC 27, 2026; free 14-inch telescope ~6:00–7:30 PM (entry closes 6:45 PM) on aries.res.in."
      },
      {
        "uid": "d2_7",
        "placeId": "zoobys",
        "time": "20:00–21:15",
        "dur": 75,
        "cost": 450,
        "tip": "Mughlai, chicken rolls & biryani on Mall Rd."
      }
    ],
    "4": [
      {
        "uid": "d4_1",
        "placeId": "kainchi_dham",
        "time": "07:00–08:30",
        "dur": 90,
        "cost": 0,
        "tip": "Leave Nainital 6:30 AM sharp to beat queues; quiet Thursday morning window."
      },
      {
        "uid": "d4_2",
        "placeId": "iheart_cafe",
        "time": "09:00–10:15",
        "dur": 75,
        "cost": 600,
        "tip": "CLOSED WEDNESDAYS (Safe on Thu!); opens 7:00 AM Thu; pancakes & woodfired pizza."
      },
      {
        "uid": "d4_3",
        "placeId": "bhimtal",
        "time": "10:30–11:45",
        "dur": 75,
        "cost": 150,
        "tip": "Quieter lower-altitude lake stroll before return drive."
      },
      {
        "uid": "d4_4",
        "placeId": "dehradun_return",
        "time": "12:00–19:30",
        "dur": 450,
        "cost": 0,
        "tip": "Depart Bhimtal by 12:00 PM sharp (7–8 hr drive) to reach Dehradun before dense night fog."
      }
    ],
    "3_clear": [
      {
        "uid": "d3c_1",
        "placeId": "naina_peak",
        "time": "06:45–12:30",
        "dur": 330,
        "cost": 50,
        "tip": "~7.8 km RT, 5–5.5 hrs moderate; ₹50 forest fee; start early for clear snow peaks."
      },
      {
        "uid": "d3c_2",
        "placeId": "cafe_chica",
        "time": "13:15–14:45",
        "dur": 90,
        "cost": 600,
        "tip": "Weekday lunch 11 AM–3 PM cutoff; call 05942-236188 to reserve."
      },
      {
        "uid": "d3c_3",
        "placeId": "st_john",
        "time": "15:15–16:15",
        "dur": 60,
        "cost": 0,
        "tip": "1846 Neo-Gothic stone church in deodar forest."
      },
      {
        "uid": "d3c_4",
        "placeId": "hanuman_garhi",
        "time": "16:45–17:45",
        "dur": 60,
        "cost": 0,
        "tip": "Founded 1952 by Neem Karoli Baba; panoramic winter sunset."
      },
      {
        "uid": "d3c_5",
        "placeId": "cafe_lakeside",
        "time": "18:30–20:00",
        "dur": 90,
        "cost": 450,
        "tip": "Relaxed post-trek dinner & hot chocolate by Naini Lake."
      }
    ],
    "3_snow": [
      {
        "uid": "d3s_1",
        "placeId": "himalaya_darshan",
        "time": "08:30–09:30",
        "dur": 60,
        "cost": 0,
        "tip": "Drive-up snow & Nanda Devi range viewpoint if Naina Peak trail is icy."
      },
      {
        "uid": "d3s_2",
        "placeId": "pangot",
        "time": "10:00–12:30",
        "dur": 150,
        "cost": 250,
        "tip": "15 km oak/pine drive; hot maggi/chai in snow; verify snow chains with driver."
      },
      {
        "uid": "d3s_3",
        "placeId": "sariyatal",
        "time": "13:30–14:45",
        "dur": 75,
        "cost": 50,
        "tip": "CLOSED THURSDAYS (Safe on Wed!); ₹50 entry, butterfly park & geodesic dome."
      },
      {
        "uid": "d3s_4",
        "placeId": "woodland_waterfall",
        "time": "15:00–16:00",
        "dur": 60,
        "cost": 50,
        "tip": "₹50 entry (or ₹188 Zoo+Botanical+Waterfall combo); last entry 4:00–4:30 PM."
      },
      {
        "uid": "d3s_5",
        "placeId": "raj_bhawan",
        "time": "16:30–17:45",
        "dur": 75,
        "cost": 100,
        "tip": "Adult ₹100 (effective Feb 1, 2026); 1899 Gothic estate + golf course."
      }
    ]
  },
  "notes": [
    {
      "id": "n1",
      "author": "Trip Guide",
      "tag": "Deadline",
      "scope": "Day 2 · ARIES Observatory",
      "text": "Apply online at aries.res.in/outreach/visitrequest by Dec 27, 2026 (1 week prior) for free 14-inch telescope slot on Tue Jan 5!",
      "resolved": false,
      "likes": [],
      "ts": "System"
    },
    {
      "id": "n2",
      "author": "Trip Guide",
      "tag": "Alert",
      "scope": "All Days · Closures",
      "text": "Tib Eat & Baker's Hut are Permanently Closed. Zoo & Sariyatal are closed Thu (safe on Tue/Wed); iHeart Cafe is closed Wed (safe on Thu).",
      "resolved": false,
      "likes": [],
      "ts": "System"
    }
  ],
  "budget": [
    {
      "id": "b1",
      "category": "Stay (3 Nights × 2 Rooms)",
      "total": 18000,
      "paidBy": "",
      "settled": false,
      "note": "Mallital / Mall Rd winter rate (~₹3,000/room/night)"
    },
    {
      "id": "b2",
      "category": "Dehradun SUV + Local Loops (4 Days)",
      "total": 15000,
      "paidBy": "",
      "settled": false,
      "note": "Includes Dehradun round-trip + Kilbury/Kainchi runs"
    },
    {
      "id": "b3",
      "category": "Food, Cafes & Hot Drinks",
      "total": 12000,
      "paidBy": "",
      "settled": false,
      "note": "THF, Luckies, Anupam, Zooby's, Cafe Chica, iHeart"
    },
    {
      "id": "b4",
      "category": "Boating, Ropeway, Zoo & Gates",
      "total": 3600,
      "paidBy": "",
      "settled": false,
      "note": "Naini boat ₹160, Ropeway ₹300, Zoo ₹150, Caves ₹60, Peak ₹50"
    },
    {
      "id": "b5",
      "category": "Nainital Car Entry, Parking & Buffer",
      "total": 2400,
      "paidBy": "",
      "settled": false,
      "note": "₹300 outside-car entry + municipal parking + tea buffer"
    }
  ],
  "packing": [
    {
      "id": "p1",
      "text": "Submit ARIES Observatory online form (by Dec 27, 2026!)",
      "cat": "Deadline",
      "done": false
    },
    {
      "id": "p2",
      "text": "Confirm hotel room heaters, morning geyser & onsite parking (by Dec 20)",
      "cat": "Deadline",
      "done": false
    },
    {
      "id": "p3",
      "text": "Lock Dehradun SUV driver & winter snow-chain backup (by Dec 22)",
      "cat": "Deadline",
      "done": false
    },
    {
      "id": "p4",
      "text": "Reserve Cafe Chica weekday lunch table for 4 (05942-236188)",
      "cat": "Deadline",
      "done": false
    },
    {
      "id": "p5",
      "text": "Heavy down/fleece jacket + thermal innerwear (0°C–11°C Jan nights)",
      "cat": "Clothing",
      "done": false
    },
    {
      "id": "p6",
      "text": "Woolen beanie, gloves, muffler & thick socks (for temple stone floors)",
      "cat": "Clothing",
      "done": false
    },
    {
      "id": "p7",
      "text": "High-grip trekking/sports shoes (for Naina Peak & Tiffin Top)",
      "cat": "Gear",
      "done": false
    },
    {
      "id": "p8",
      "text": "₹2,000/person in ₹100/₹500 cash notes (boats, Ropeway, forest gates)",
      "cat": "Essentials",
      "done": false
    },
    {
      "id": "p9",
      "text": "Original Govt Photo ID (mandatory for Raj Bhawan & ARIES gate)",
      "cat": "Essentials",
      "done": false
    },
    {
      "id": "p10",
      "text": "Avomine (winding hill roads), paracetamol, lip balm & power bank",
      "cat": "Health",
      "done": false
    }
  ]
};

  function getWikimediaUrl(placeId) {
    if (!placeId || !Object.prototype.hasOwnProperty.call(PHOTO_MAP, placeId)) return "";
    const entry = PHOTO_MAP[placeId];
    return entry && entry.file
      ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(entry.file)}?width=800`
      : "";
  }

  function getPhotoCtx(placeId) {
    if (!placeId || !Object.prototype.hasOwnProperty.call(PHOTO_MAP, placeId)) return "";
    return (PHOTO_MAP[placeId] && PHOTO_MAP[placeId].ctx) || "";
  }

  window.TripApp.data = {
    PHOTO_MAP,
    WIKI_PLACES,
    LOGISTICS_STOPS,
    PLACE_MAP,
    DAY_META,
    QUICK_CALLS,
    BUILTIN_CITY_NAINITAL,
    NAINITAL_DEFAULTS,
    getWikimediaUrl,
    getPhotoCtx
  };
})();
