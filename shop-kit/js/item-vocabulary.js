// The shared item vocabulary: the common item codes every CornerNet shop maps its products
// to, so a basket agent can compare "toor dal 1 kg" across shops. Fictional sample data.
//
// Each item: code (stable id), name (plain English), aliases (what people type, lower case),
// category (what a shop sells; a shop lists the categories it stocks), baseUnit (how unit
// prices are shown: kg -> ₹/kg, l -> ₹/L, piece -> ₹ each).
//
// This is also the standards proposal for Phase 4: an open item vocabulary for agent baskets.

export const CATEGORIES = {
  staples: "Rice, atta and dal",
  oil: "Cooking oil and ghee",
  spices: "Spices and salt",
  beverages: "Tea, coffee and sugar",
  snacks: "Biscuits and snacks",
  household: "Soap and cleaning",
  vegetables: "Vegetables",
  fruit: "Fruit",
  herbs: "Greens and herbs",
  dairy: "Milk, curd and paneer",
  eggs: "Eggs",
  bakery: "Bread, buns and cakes",
};

export const ITEMS = [
  // staples
  { code: "rice", name: "Rice (sona masoori)", aliases: ["rice", "sona masoori", "chawal"], category: "staples", baseUnit: "kg" },
  { code: "basmati-rice", name: "Basmati rice", aliases: ["basmati", "basmati rice"], category: "staples", baseUnit: "kg" },
  { code: "atta", name: "Wheat atta", aliases: ["atta", "wheat flour", "chapati flour", "wheat atta"], category: "staples", baseUnit: "kg" },
  { code: "toor-dal", name: "Toor dal", aliases: ["toor dal", "tur dal", "arhar dal", "toor", "arhar", "dal"], category: "staples", baseUnit: "kg" },
  { code: "moong-dal", name: "Moong dal", aliases: ["moong dal", "moong", "mung dal"], category: "staples", baseUnit: "kg" },
  { code: "chana-dal", name: "Chana dal", aliases: ["chana dal", "chana"], category: "staples", baseUnit: "kg" },
  { code: "rava", name: "Rava (sooji)", aliases: ["rava", "sooji", "suji", "semolina"], category: "staples", baseUnit: "kg" },
  { code: "poha", name: "Poha", aliases: ["poha", "flattened rice", "avalakki"], category: "staples", baseUnit: "kg" },
  // oil
  { code: "sunflower-oil", name: "Sunflower oil", aliases: ["sunflower oil", "oil", "cooking oil", "refined oil"], category: "oil", baseUnit: "l" },
  { code: "groundnut-oil", name: "Groundnut oil", aliases: ["groundnut oil", "peanut oil"], category: "oil", baseUnit: "l" },
  { code: "ghee", name: "Ghee", aliases: ["ghee", "cow ghee"], category: "dairy", baseUnit: "l" },
  // spices
  { code: "salt", name: "Salt", aliases: ["salt", "iodised salt", "namak"], category: "spices", baseUnit: "kg" },
  { code: "turmeric", name: "Turmeric powder", aliases: ["turmeric", "haldi", "turmeric powder"], category: "spices", baseUnit: "kg" },
  { code: "chilli-powder", name: "Red chilli powder", aliases: ["chilli powder", "red chilli powder", "mirchi powder", "chili powder"], category: "spices", baseUnit: "kg" },
  { code: "mustard-seeds", name: "Mustard seeds", aliases: ["mustard", "mustard seeds", "rai"], category: "spices", baseUnit: "kg" },
  { code: "cumin", name: "Cumin seeds", aliases: ["cumin", "jeera", "cumin seeds"], category: "spices", baseUnit: "kg" },
  // beverages
  { code: "tea", name: "Tea powder", aliases: ["tea", "tea powder", "chai", "chai patti"], category: "beverages", baseUnit: "kg" },
  { code: "coffee", name: "Filter coffee powder", aliases: ["coffee", "coffee powder", "filter coffee"], category: "beverages", baseUnit: "kg" },
  { code: "sugar", name: "Sugar", aliases: ["sugar", "sakkare", "cheeni"], category: "beverages", baseUnit: "kg" },
  // snacks
  { code: "biscuits", name: "Biscuits", aliases: ["biscuits", "biscuit", "glucose biscuits", "cookies"], category: "snacks", baseUnit: "piece" },
  { code: "mixture", name: "Namkeen mixture", aliases: ["mixture", "namkeen", "khara"], category: "snacks", baseUnit: "kg" },
  // household
  { code: "bath-soap", name: "Bath soap", aliases: ["soap", "bath soap", "bathing soap"], category: "household", baseUnit: "piece" },
  { code: "detergent", name: "Detergent powder", aliases: ["detergent", "washing powder", "surf"], category: "household", baseUnit: "kg" },
  { code: "dish-soap", name: "Dishwash bar", aliases: ["dishwash", "dish soap", "dishwash bar", "vim"], category: "household", baseUnit: "piece" },
  // vegetables
  { code: "onion", name: "Onion", aliases: ["onion", "onions", "pyaz", "eerulli"], category: "vegetables", baseUnit: "kg" },
  { code: "tomato", name: "Tomato", aliases: ["tomato", "tomatoes", "tamatar"], category: "vegetables", baseUnit: "kg" },
  { code: "potato", name: "Potato", aliases: ["potato", "potatoes", "aloo", "alu"], category: "vegetables", baseUnit: "kg" },
  { code: "carrot", name: "Carrot", aliases: ["carrot", "carrots", "gajar"], category: "vegetables", baseUnit: "kg" },
  { code: "beans", name: "French beans", aliases: ["beans", "french beans", "green beans"], category: "vegetables", baseUnit: "kg" },
  { code: "cucumber", name: "Cucumber", aliases: ["cucumber", "cucumbers", "kheera"], category: "vegetables", baseUnit: "kg" },
  { code: "capsicum", name: "Capsicum", aliases: ["capsicum", "bell pepper", "shimla mirch"], category: "vegetables", baseUnit: "kg" },
  { code: "ginger", name: "Ginger", aliases: ["ginger", "adrak"], category: "vegetables", baseUnit: "kg" },
  { code: "garlic", name: "Garlic", aliases: ["garlic", "lasun", "lehsun"], category: "vegetables", baseUnit: "kg" },
  { code: "green-chilli", name: "Green chilli", aliases: ["green chilli", "green chillies", "chilli", "chillies", "hari mirch", "green chili"], category: "vegetables", baseUnit: "kg" },
  { code: "lemon", name: "Lemon", aliases: ["lemon", "lemons", "lime", "nimbu"], category: "vegetables", baseUnit: "piece" },
  // herbs
  { code: "coriander", name: "Coriander (bunch)", aliases: ["coriander", "dhania", "cilantro", "kothambari"], category: "herbs", baseUnit: "piece" },
  { code: "mint", name: "Mint (bunch)", aliases: ["mint", "pudina"], category: "herbs", baseUnit: "piece" },
  { code: "curry-leaves", name: "Curry leaves (bunch)", aliases: ["curry leaves", "curry leaf", "kadi patta"], category: "herbs", baseUnit: "piece" },
  { code: "spinach", name: "Spinach (bunch)", aliases: ["spinach", "palak"], category: "herbs", baseUnit: "piece" },
  // fruit
  { code: "banana", name: "Banana", aliases: ["banana", "bananas", "kela"], category: "fruit", baseUnit: "piece" },
  { code: "apple", name: "Apple", aliases: ["apple", "apples"], category: "fruit", baseUnit: "kg" },
  { code: "papaya", name: "Papaya", aliases: ["papaya"], category: "fruit", baseUnit: "piece" },
  // dairy
  { code: "milk", name: "Milk", aliases: ["milk", "doodh", "haalu", "toned milk", "full cream milk"], category: "dairy", baseUnit: "l" },
  { code: "curd", name: "Curd", aliases: ["curd", "dahi", "yogurt", "yoghurt", "mosaru"], category: "dairy", baseUnit: "kg" },
  { code: "paneer", name: "Paneer", aliases: ["paneer", "cottage cheese"], category: "dairy", baseUnit: "kg" },
  { code: "butter", name: "Butter", aliases: ["butter"], category: "dairy", baseUnit: "kg" },
  { code: "cheese", name: "Cheese slices", aliases: ["cheese", "cheese slices"], category: "dairy", baseUnit: "kg" },
  // eggs
  { code: "eggs", name: "Eggs", aliases: ["eggs", "egg", "ande", "anda"], category: "eggs", baseUnit: "piece" },
  // bakery
  { code: "bread", name: "Bread (loaf)", aliases: ["bread", "white bread", "sandwich bread", "loaf"], category: "bakery", baseUnit: "piece" },
  { code: "brown-bread", name: "Brown bread (loaf)", aliases: ["brown bread", "wheat bread", "whole wheat bread"], category: "bakery", baseUnit: "piece" },
  { code: "buns", name: "Buns", aliases: ["buns", "bun", "pav"], category: "bakery", baseUnit: "piece" },
  { code: "cake", name: "Cake", aliases: ["cake", "chocolate cake", "tea cake"], category: "bakery", baseUnit: "piece" },
  { code: "rusk", name: "Rusk", aliases: ["rusk", "toast", "rusks"], category: "bakery", baseUnit: "piece" },
];

export const ITEM_BY_CODE = Object.fromEntries(ITEMS.map((item) => [item.code, item]));

/** Base-unit size of a pack: {pack, unit} -> number of baseUnit. g -> kg/1000, ml -> l/1000. */
export function toBaseUnits(pack, unit, baseUnit) {
  if (baseUnit === "kg") return unit === "g" ? pack / 1000 : unit === "kg" ? pack : NaN;
  if (baseUnit === "l") return unit === "ml" ? pack / 1000 : unit === "l" ? pack : NaN;
  if (baseUnit === "piece") return unit === "piece" ? pack : NaN;
  return NaN;
}

export const UNIT_LABEL = { kg: "₹/kg", l: "₹/L", piece: "₹ each" };
