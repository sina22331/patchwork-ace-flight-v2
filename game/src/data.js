// Patchwork Ace II — data tables. Everything quantified in the title is
// generated from these tables: 36 farms, 12 crops, 18 contracts x 10 gates
// = 180 spray gates, 8 weathers, 24 landmarks, a 28-day season calendar.

export const CROPS = [
  { name: "Wheat",     hue: "#e8b93e", deep: "#b9821e", row: "#f6d97a", price: 42, water: 38, spray: "Mist" },
  { name: "Sunflower", hue: "#f2a71b", deep: "#c97a0a", row: "#ffd23e", price: 58, water: 44, spray: "Bloom" },
  { name: "Alfalfa",   hue: "#58a83c", deep: "#35701f", row: "#8fd06a", price: 36, water: 62, spray: "Feed" },
  { name: "Lavender",  hue: "#8b6fc7", deep: "#5f439c", row: "#b79ae8", price: 74, water: 30, spray: "Oil" },
  { name: "Corn",      hue: "#7db33a", deep: "#4c7a1e", row: "#c9e36a", price: 47, water: 55, spray: "Feed" },
  { name: "Poppy",     hue: "#d94f3d", deep: "#a02c1d", row: "#ff8a70", price: 69, water: 26, spray: "Petal" },
  { name: "Soy",       hue: "#4f9e57", deep: "#2c6b34", row: "#86c98d", price: 44, water: 58, spray: "Feed" },
  { name: "Rapeseed",  hue: "#f0d83a", deep: "#c2a812", row: "#fff08a", price: 51, water: 40, spray: "Bloom" },
  { name: "Clover",    hue: "#3fae6a", deep: "#1f7a44", row: "#7ed9a4", price: 39, water: 66, spray: "Mist" },
  { name: "Barley",    hue: "#d9a94e", deep: "#a57624", row: "#f2cf8a", price: 41, water: 36, spray: "Mist" },
  { name: "Mint",      hue: "#2fae8f", deep: "#17755d", row: "#6fd9bc", price: 63, water: 60, spray: "Oil" },
  { name: "Flax",      hue: "#6a8fd0", deep: "#3f62a3", row: "#a9c2ec", price: 55, water: 48, spray: "Petal" },
];

const FARM_WORDS = [
  "Amber", "Briar", "Clover", "Daisy", "Elm", "Fennel", "Golden", "Hazel",
  "Ivy", "Juniper", "Kestrel", "Lark", "Maple", "Nettle", "Ochre", "Poppy",
  "Quilt", "Rowan", "Sorrel", "Tansy", "Umber", "Vetch", "Willow", "Yarrow",
  "Alder", "Borage", "Chicory", "Damson", "Elder", "Foxglove", "Gorse",
  "Heather", "Indigo", "Jasmine", "Knapweed", "Linden",
];
const FARM_KINDS = ["Acres", "Fields", "Patch", "Meadow", "Hollow", "Ridge"];

// 36 named farms on a 6 x 6 patchwork grid. Coverage and moisture persist
// per farm (and per cell inside it) across days: the core visible system.
export const FARMS = FARM_WORDS.map((word, i) => ({
  id: i,
  name: `${word} ${FARM_KINDS[i % FARM_KINDS.length]}`,
  crop: i % CROPS.length,
  col: i % 6,
  row: Math.floor(i / 6),
  acres: 18 + ((i * 37) % 64),
  farmer: ["Mabel", "Tomas", "Priya", "Hugo", "Ines", "Silas"][i % 6],
}));

// 18 contracts, each a 10-gate spray run over one farm = 180 gates total.
export const CONTRACTS = Array.from({ length: 18 }, (_, i) => {
  const farm = FARMS[(i * 2 + (i > 8 ? 1 : 0)) % 36];
  return {
    id: i,
    farm: farm.id,
    crop: farm.crop,
    gates: 10,
    pay: 180 + ((i * 53) % 260),
    bonus: 40 + ((i * 29) % 90),
    grade: ["C", "B", "B", "A", "A", "S"][i % 6],
    note: ["gentle rows", "river bend", "windmill pass", "barn line",
           "hedgerow slalom", "sunrise run"][i % 6],
  };
});

export const WEATHERS = [
  { name: "Golden Calm",  icon: "sun",   wind: 0.0,  drift: 0,    pay: 1.0,  sky: ["#2f7fd0", "#7ec3ee", "#ffe9b8"] },
  { name: "Trade Breeze", icon: "wind",  wind: 0.35, drift: 1,    pay: 1.15, sky: ["#2b74c4", "#8fcdf2", "#fff0c4"] },
  { name: "High Cirrus",  icon: "cloud", wind: 0.15, drift: 0,    pay: 1.05, sky: ["#3a86d4", "#a5d6f4", "#fff3cf"] },
  { name: "Pollen Drift", icon: "pollen",wind: 0.25, drift: -1,   pay: 1.2,  sky: ["#2f7fc8", "#93cfee", "#ffedb4"] },
  { name: "River Mist",   icon: "mist",  wind: 0.1,  drift: 0,    pay: 1.25, sky: ["#4a90c8", "#b3d9ee", "#f4ecd2"] },
  { name: "Crosswind",    icon: "gust",  wind: 0.6,  drift: -1,   pay: 1.4,  sky: ["#2768b4", "#7ab8e8", "#ffe6ae"] },
  { name: "Heat Haze",    icon: "haze",  wind: 0.2,  drift: 1,    pay: 1.3,  sky: ["#3580cc", "#9fd0f0", "#fff0bc"] },
  { name: "Fair Cumulus", icon: "puff",  wind: 0.3,  drift: 1,    pay: 1.1,  sky: ["#2c7ac6", "#8ac8f0", "#fff2c8"] },
];

export const LANDMARKS = [
  "Red Barn", "Stone Windmill", "River Bend", "Water Tower", "Grain Silo",
  "Hedgerow Arch", "Old Oak", "Market Square", "Rail Crossing", "Pond Mirror",
  "Chapel Spire", "Haystack Row", "Canal Lock", "Beehive Bank", "Orchard Gate",
  "Stone Bridge", "Sundial Hill", "Kite Field", "Lighthouse Pond", "Mill Race",
  "Poplar Avenue", "Sheep Fold", "Glasshouse", "Lookout Tower",
];

// 28-day season: weather, market days, frost warning, fair day.
export const CALENDAR = Array.from({ length: 28 }, (_, d) => ({
  day: d + 1,
  weather: (d * 3 + Math.floor(d / 4)) % 8,
  event: d === 6 || d === 13 || d === 20 ? "Market Day"
       : d === 24 ? "Frost in 3 days"
       : d === 27 ? "Harvest Fair"
       : d === 9 ? "Bee Day" : "",
  bestCrop: (d * 5 + 2) % 12,
}));

export const UPGRADES = [
  { name: "Wide Booms",    cost: 300, desc: "+40% spray width" },
  { name: "Calm Engine",   cost: 450, desc: "steadier in crosswind" },
  { name: "Big Hopper",    cost: 380, desc: "spray tank +60%" },
  { name: "Gold Trim",     cost: 600, desc: "contracts pay +10%" },
  { name: "Feather Prop",  cost: 520, desc: "gentler climb & sink" },
  { name: "Patchwork Skin",cost: 240, desc: "quilt livery, +style" },
];

export const ACHIEVEMENTS = [
  { name: "First Pass",     desc: "clear a spray gate" },
  { name: "Contract Ace",   desc: "finish 5 contracts" },
  { name: "Quilt Master",   desc: "cover 20 farms past 50%" },
  { name: "Gate Runner",    desc: "thread 100 gates" },
  { name: "Fair Weather",   desc: "fly all 8 weathers" },
  { name: "Golden Season",  desc: "earn 5,000 coins" },
  { name: "No Crop Left",   desc: "spray all 12 crops" },
  { name: "Endless Ace",    desc: "30 gates in Endless" },
];

export const RATINGS = ["—", "C", "B", "A", "S", "SS"];
export function ratingFor(coverage, gatesHit, gatesTotal) {
  const score = coverage * 0.6 + (gatesTotal ? (gatesHit / gatesTotal) * 40 : 0);
  return score >= 92 ? "SS" : score >= 82 ? "S" : score >= 68 ? "A"
       : score >= 50 ? "B" : score >= 30 ? "C" : "—";
}

// Small deterministic RNG so staged screenshots and runs are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
