// The shared item vocabulary: the common item codes every CornerNet shop maps its products
// to, so a basket agent can compare "toor dal 1 kg" across shops. Fictional sample data.
//
// Each item: code (stable id), name (plain English), aliases (what people type, lower case),
// category (what a shop sells; a shop lists the categories it stocks), baseUnit (how unit
// prices are shown: kg -> ₹/kg, l -> ₹/L, piece -> ₹ each), and spoken (what people say or type
// in Telugu, Hindi and Kannada, in the language's own script and in Latin letters, lower case).
// The spoken words were written by a non-native speaker of Hindi and Kannada: see
// basket/tests/spoken-phrases.json for which ones still need a native speaker's check.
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
  { code: "rice", name: "Rice (sona masoori)", aliases: ["rice", "sona masoori", "chawal"], category: "staples", baseUnit: "kg",
    spoken: { te: ["బియ్యం", "biyyam"], hi: ["चावल", "chawal", "chaval"], kn: ["ಅಕ್ಕಿ", "akki"] } },
  { code: "basmati-rice", name: "Basmati rice", aliases: ["basmati", "basmati rice"], category: "staples", baseUnit: "kg",
    spoken: { te: ["బాస్మతి బియ్యం", "basmati biyyam"], hi: ["बासमती चावल", "basmati chawal"], kn: ["ಬಾಸ್ಮತಿ ಅಕ್ಕಿ", "basmati akki"] } },
  { code: "atta", name: "Wheat atta", aliases: ["atta", "wheat flour", "chapati flour", "wheat atta"], category: "staples", baseUnit: "kg",
    spoken: { te: ["గోధుమ పిండి", "గోధుమపిండి", "godhuma pindi"], hi: ["आटा", "गेहूं का आटा", "aata"], kn: ["ಗೋಧಿ ಹಿಟ್ಟು", "godhi hittu"] } },
  { code: "toor-dal", name: "Toor dal", aliases: ["toor dal", "tur dal", "arhar dal", "toor", "arhar", "dal"], category: "staples", baseUnit: "kg",
    spoken: { te: ["కందిపప్పు", "కంది పప్పు", "kandipappu", "kandi pappu"], hi: ["तूर दाल", "अरहर दाल", "तुअर दाल", "arhar ki dal"], kn: ["ತೊಗರಿ ಬೇಳೆ", "ತೊಗರಿಬೇಳೆ", "togari bele"] } },
  { code: "moong-dal", name: "Moong dal", aliases: ["moong dal", "moong", "mung dal"], category: "staples", baseUnit: "kg",
    spoken: { te: ["పెసరపప్పు", "పెసర పప్పు", "pesarapappu", "pesara pappu"], hi: ["मूंग दाल", "मूँग दाल"], kn: ["ಹೆಸರು ಬೇಳೆ", "ಹೆಸರುಬೇಳೆ", "hesaru bele"] } },
  { code: "chana-dal", name: "Chana dal", aliases: ["chana dal", "chana"], category: "staples", baseUnit: "kg",
    spoken: { te: ["శనగపప్పు", "శనగ పప్పు", "senagapappu", "senaga pappu"], hi: ["चना दाल"], kn: ["ಕಡಲೆ ಬೇಳೆ", "ಕಡಲೆಬೇಳೆ", "kadale bele"] } },
  { code: "rava", name: "Rava (sooji)", aliases: ["rava", "sooji", "suji", "semolina"], category: "staples", baseUnit: "kg",
    spoken: { te: ["రవ్వ", "ఉప్మా రవ్వ", "ravva"], hi: ["सूजी", "रवा", "suji"], kn: ["ರವೆ", "rave"] } },
  { code: "poha", name: "Poha", aliases: ["poha", "flattened rice", "avalakki"], category: "staples", baseUnit: "kg",
    spoken: { te: ["అటుకులు", "atukulu"], hi: ["पोहा", "चिवड़ा"], kn: ["ಅವಲಕ್ಕಿ", "avalakki"] } },
  // oil
  { code: "sunflower-oil", name: "Sunflower oil", aliases: ["sunflower oil", "oil", "cooking oil", "refined oil"], category: "oil", baseUnit: "l",
    spoken: { te: ["సన్‌ఫ్లవర్ ఆయిల్", "సన్‌ఫ్లవర్ నూనె", "sunflower noone"], hi: ["सूरजमुखी तेल", "सनफ्लावर तेल", "surajmukhi tel"], kn: ["ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ", "suryakanti enne"] } },
  { code: "groundnut-oil", name: "Groundnut oil", aliases: ["groundnut oil", "peanut oil"], category: "oil", baseUnit: "l",
    spoken: { te: ["వేరుశెనగ నూనె", "పల్లీ నూనె", "verusenaga noone", "palli noone"], hi: ["मूंगफली का तेल", "मूंगफली तेल", "moongphali tel"], kn: ["ಕಡಲೆಕಾಯಿ ಎಣ್ಣೆ", "kadalekayi enne"] } },
  { code: "ghee", name: "Ghee", aliases: ["ghee", "cow ghee"], category: "dairy", baseUnit: "l",
    spoken: { te: ["నెయ్యి", "neyyi"], hi: ["घी"], kn: ["ತುಪ್ಪ", "tuppa"] } },
  // spices
  { code: "salt", name: "Salt", aliases: ["salt", "iodised salt", "namak"], category: "spices", baseUnit: "kg",
    spoken: { te: ["ఉప్పు", "uppu"], hi: ["नमक", "namak"], kn: ["ಉಪ್ಪು"] } },
  { code: "turmeric", name: "Turmeric powder", aliases: ["turmeric", "haldi", "turmeric powder"], category: "spices", baseUnit: "kg",
    spoken: { te: ["పసుపు", "pasupu"], hi: ["हल्दी", "haldi"], kn: ["ಅರಿಶಿನ", "arishina"] } },
  { code: "chilli-powder", name: "Red chilli powder", aliases: ["chilli powder", "red chilli powder", "mirchi powder", "chili powder"], category: "spices", baseUnit: "kg",
    spoken: { te: ["కారం", "కారం పొడి", "karam", "karam podi"], hi: ["लाल मिर्च पाउडर", "मिर्च पाउडर", "lal mirch powder", "mirchi powder"], kn: ["ಖಾರದ ಪುಡಿ", "kharada pudi"] } },
  { code: "mustard-seeds", name: "Mustard seeds", aliases: ["mustard", "mustard seeds", "rai"], category: "spices", baseUnit: "kg",
    spoken: { te: ["ఆవాలు", "aavalu"], hi: ["राई", "सरसों", "sarson", "rai"], kn: ["ಸಾಸಿವೆ", "sasive"] } },
  { code: "cumin", name: "Cumin seeds", aliases: ["cumin", "jeera", "cumin seeds"], category: "spices", baseUnit: "kg",
    spoken: { te: ["జీలకర్ర", "jeelakarra"], hi: ["जीरा", "jeera", "zeera"], kn: ["ಜೀರಿಗೆ", "jeerige"] } },
  // beverages
  { code: "tea", name: "Tea powder", aliases: ["tea", "tea powder", "chai", "chai patti"], category: "beverages", baseUnit: "kg",
    spoken: { te: ["టీ పొడి", "టీపొడి", "tea podi"], hi: ["चाय पत्ती", "चायपत्ती", "चाय", "chai patti", "chai"], kn: ["ಚಹಾ ಪುಡಿ", "ಟೀ ಪುಡಿ", "chaha pudi"] } },
  { code: "coffee", name: "Filter coffee powder", aliases: ["coffee", "coffee powder", "filter coffee"], category: "beverages", baseUnit: "kg",
    spoken: { te: ["కాఫీ పొడి", "coffee podi"], hi: ["कॉफी", "कॉफ़ी"], kn: ["ಕಾಫಿ ಪುಡಿ", "coffee pudi"] } },
  { code: "sugar", name: "Sugar", aliases: ["sugar", "sakkare", "cheeni"], category: "beverages", baseUnit: "kg",
    spoken: { te: ["చక్కెర", "పంచదార", "chakkera", "panchadara"], hi: ["चीनी", "शक्कर", "cheeni", "chini", "shakkar"], kn: ["ಸಕ್ಕರೆ", "sakkare"] } },
  // snacks
  { code: "biscuits", name: "Biscuits", aliases: ["biscuits", "biscuit", "glucose biscuits", "cookies"], category: "snacks", baseUnit: "piece",
    spoken: { te: ["బిస్కెట్లు", "బిస్కెట్"], hi: ["बिस्कुट", "बिस्किट"], kn: ["ಬಿಸ್ಕತ್", "ಬಿಸ್ಕೆಟ್"] } },
  { code: "mixture", name: "Namkeen mixture", aliases: ["mixture", "namkeen", "khara"], category: "snacks", baseUnit: "kg" },
  // household
  { code: "bath-soap", name: "Bath soap", aliases: ["soap", "bath soap", "bathing soap"], category: "household", baseUnit: "piece",
    spoken: { te: ["సబ్బు", "sabbu"], hi: ["साबुन", "sabun"], kn: ["ಸೋಪು", "ಸಾಬೂನು"] } },
  { code: "detergent", name: "Detergent powder", aliases: ["detergent", "washing powder", "surf"], category: "household", baseUnit: "kg" },
  { code: "dish-soap", name: "Dishwash bar", aliases: ["dishwash", "dish soap", "dishwash bar", "vim"], category: "household", baseUnit: "piece" },
  // vegetables
  { code: "onion", name: "Onion", aliases: ["onion", "onions", "pyaz", "eerulli"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["ఉల్లిపాయ", "ఉల్లిపాయలు", "ఉల్లిగడ్డ", "ఉల్లిగడ్డలు", "ullipaya", "ullipayalu", "ulligadda", "ulligaddalu"], hi: ["प्याज", "प्याज़", "pyaaz", "pyaz", "pyaj", "kanda"], kn: ["ಈರುಳ್ಳಿ", "eerulli", "irulli"] } },
  { code: "tomato", name: "Tomato", aliases: ["tomato", "tomatoes", "tamatar"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["టమాటా", "టమాటాలు", "టమోటా", "టమాట", "టొమాటో", "tamata", "tamatalu"], hi: ["टमाटर", "tamatar"], kn: ["ಟೊಮೆಟೊ", "ಟೊಮ್ಯಾಟೊ", "ಟೊಮೇಟೊ"] } },
  { code: "potato", name: "Potato", aliases: ["potato", "potatoes", "aloo", "alu"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["బంగాళాదుంప", "బంగాళాదుంపలు", "బంగాళదుంప", "బంగాళదుంపలు", "ఆలుగడ్డ", "ఆలుగడ్డలు", "bangaladumpa", "bangaladumpalu", "alugadda", "alugaddalu"], hi: ["आलू", "aalu"], kn: ["ಆಲೂಗಡ್ಡೆ", "ಆಲೂಗೆಡ್ಡೆ", "aloogadde", "alugadde"] } },
  { code: "carrot", name: "Carrot", aliases: ["carrot", "carrots", "gajar"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["క్యారెట్", "క్యారెట్లు"], hi: ["गाजर", "gajar"], kn: ["ಕ್ಯಾರೆಟ್", "gajjari"] } },
  { code: "beans", name: "French beans", aliases: ["beans", "french beans", "green beans"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["బీన్స్"], hi: ["बीन्स", "फ्रेंच बीन्स"], kn: ["ಬೀನ್ಸ್", "ಹುರುಳಿಕಾಯಿ", "hurulikayi"] } },
  { code: "cucumber", name: "Cucumber", aliases: ["cucumber", "cucumbers", "kheera"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["దోసకాయ", "దోసకాయలు", "కీరదోస", "dosakaya", "keera dosa"], hi: ["खीरा", "ककड़ी", "kheera", "kakdi"], kn: ["ಸೌತೆಕಾಯಿ", "southekayi"] } },
  { code: "capsicum", name: "Capsicum", aliases: ["capsicum", "bell pepper", "shimla mirch"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["క్యాప్సికం", "క్యాప్సికమ్"], hi: ["शिमला मिर्च", "shimla mirch"], kn: ["ಕ್ಯಾಪ್ಸಿಕಂ", "ದೊಣ್ಣೆ ಮೆಣಸಿನಕಾಯಿ", "donne menasinakayi"] } },
  { code: "ginger", name: "Ginger", aliases: ["ginger", "adrak"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["అల్లం", "allam"], hi: ["अदरक", "adrak"], kn: ["ಶುಂಠಿ", "shunti"] } },
  { code: "garlic", name: "Garlic", aliases: ["garlic", "lasun", "lehsun"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["వెల్లుల్లి", "vellulli"], hi: ["लहसुन", "lahsun", "lehsun"], kn: ["ಬೆಳ್ಳುಳ್ಳಿ", "bellulli"] } },
  { code: "green-chilli", name: "Green chilli", aliases: ["green chilli", "green chillies", "chilli", "chillies", "hari mirch", "green chili"], category: "vegetables", baseUnit: "kg",
    spoken: { te: ["పచ్చిమిర్చి", "పచ్చి మిర్చి", "పచ్చిమిరపకాయలు", "pachimirchi", "pachi mirchi"], hi: ["हरी मिर्च", "hari mirch", "hari mirchi"], kn: ["ಹಸಿ ಮೆಣಸಿನಕಾಯಿ", "ಹಸಿಮೆಣಸಿನಕಾಯಿ", "hasi menasinakayi"] } },
  { code: "lemon", name: "Lemon", aliases: ["lemon", "lemons", "lime", "nimbu"], category: "vegetables", baseUnit: "piece",
    spoken: { te: ["నిమ్మకాయ", "నిమ్మకాయలు", "nimmakaya", "nimmakayalu"], hi: ["नींबू", "निम्बू", "nimbu", "nimboo"], kn: ["ನಿಂಬೆಹಣ್ಣು", "ನಿಂಬೆ ಹಣ್ಣು", "ನಿಂಬೆ", "nimbe hannu", "nimbehannu"] } },
  // herbs
  { code: "coriander", name: "Coriander (bunch)", aliases: ["coriander", "dhania", "cilantro", "kothambari"], category: "herbs", baseUnit: "piece",
    spoken: { te: ["కొత్తిమీర", "కొత్తిమీర కట్ట", "kothimeera", "kottimeera", "kothimira"], hi: ["धनिया", "हरा धनिया", "धनिया पत्ती", "dhaniya", "hara dhaniya", "dhania"], kn: ["ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು", "ಕೊತ್ತಂಬರಿ", "kottambari soppu", "kottambari"] } },
  { code: "mint", name: "Mint (bunch)", aliases: ["mint", "pudina"], category: "herbs", baseUnit: "piece",
    spoken: { te: ["పుదీనా", "pudina"], hi: ["पुदीना", "पोदीना", "pudina"], kn: ["ಪುದೀನ", "ಪುದೀನಾ", "pudina"] } },
  { code: "curry-leaves", name: "Curry leaves (bunch)", aliases: ["curry leaves", "curry leaf", "kadi patta"], category: "herbs", baseUnit: "piece",
    spoken: { te: ["కరివేపాకు", "karivepaku"], hi: ["करी पत्ता", "कड़ी पत्ता", "kari patta", "kadi patta"], kn: ["ಕರಿಬೇವು", "karibevu"] } },
  { code: "spinach", name: "Spinach (bunch)", aliases: ["spinach", "palak"], category: "herbs", baseUnit: "piece",
    spoken: { te: ["పాలకూర", "palakura"], hi: ["पालक", "palak"], kn: ["ಪಾಲಕ್ ಸೊಪ್ಪು", "ಪಾಲಕ್", "palak soppu"] } },
  // fruit
  { code: "banana", name: "Banana", aliases: ["banana", "bananas", "kela"], category: "fruit", baseUnit: "piece",
    spoken: { te: ["అరటిపండు", "అరటిపండ్లు", "అరటి పండ్లు", "aratipandu", "aratipandlu", "arati pandlu"], hi: ["केला", "केले", "kela", "kele"], kn: ["ಬಾಳೆಹಣ್ಣು", "ಬಾಳೆ ಹಣ್ಣು", "balehannu", "bale hannu"] } },
  { code: "apple", name: "Apple", aliases: ["apple", "apples"], category: "fruit", baseUnit: "kg",
    spoken: { te: ["యాపిల్", "ఆపిల్", "యాపిల్స్"], hi: ["सेब", "seb"], kn: ["ಸೇಬು", "sebu"] } },
  { code: "papaya", name: "Papaya", aliases: ["papaya"], category: "fruit", baseUnit: "piece",
    spoken: { te: ["బొప్పాయి", "boppayi"], hi: ["पपीता", "papita"], kn: ["ಪಪ್ಪಾಯಿ", "pappayi"] } },
  // dairy
  { code: "milk", name: "Milk", aliases: ["milk", "doodh", "haalu", "toned milk", "full cream milk"], category: "dairy", baseUnit: "l",
    spoken: { te: ["పాలు", "paalu", "palu"], hi: ["दूध", "doodh", "dudh"], kn: ["ಹಾಲು", "haalu", "halu"] } },
  { code: "curd", name: "Curd", aliases: ["curd", "dahi", "yogurt", "yoghurt", "mosaru"], category: "dairy", baseUnit: "kg",
    spoken: { te: ["పెరుగు", "perugu"], hi: ["दही", "dahi"], kn: ["ಮೊಸರು", "mosaru"] } },
  { code: "paneer", name: "Paneer", aliases: ["paneer", "cottage cheese"], category: "dairy", baseUnit: "kg",
    spoken: { te: ["పనీర్"], hi: ["पनीर"], kn: ["ಪನೀರ್"] } },
  { code: "butter", name: "Butter", aliases: ["butter"], category: "dairy", baseUnit: "kg",
    spoken: { te: ["వెన్న", "venna"], hi: ["मक्खन", "makhan", "makkhan"], kn: ["ಬೆಣ್ಣೆ", "benne"] } },
  { code: "cheese", name: "Cheese slices", aliases: ["cheese", "cheese slices"], category: "dairy", baseUnit: "kg" },
  // eggs
  { code: "eggs", name: "Eggs", aliases: ["eggs", "egg", "ande", "anda"], category: "eggs", baseUnit: "piece",
    spoken: { te: ["గుడ్లు", "గుడ్డు", "కోడిగుడ్లు", "కోడి గుడ్లు", "gudlu", "guddu", "kodi gudlu", "kodiguddu"], hi: ["अंडे", "अंडा", "अण्डे", "अण्डा", "anda", "ande"], kn: ["ಮೊಟ್ಟೆ", "ಮೊಟ್ಟೆಗಳು", "motte", "mottegalu"] } },
  // bakery
  { code: "bread", name: "Bread (loaf)", aliases: ["bread", "white bread", "sandwich bread", "loaf"], category: "bakery", baseUnit: "piece",
    spoken: { te: ["బ్రెడ్", "బ్రెడ్డు"], hi: ["ब्रेड", "डबल रोटी", "double roti"], kn: ["ಬ್ರೆಡ್"] } },
  { code: "brown-bread", name: "Brown bread (loaf)", aliases: ["brown bread", "wheat bread", "whole wheat bread"], category: "bakery", baseUnit: "piece" },
  { code: "buns", name: "Buns", aliases: ["buns", "bun", "pav"], category: "bakery", baseUnit: "piece",
    spoken: { te: ["బన్", "బన్నులు"], hi: ["बन", "पाव रोटी"], kn: ["ಬನ್"] } },
  { code: "cake", name: "Cake", aliases: ["cake", "chocolate cake", "tea cake"], category: "bakery", baseUnit: "piece",
    spoken: { te: ["కేక్"], hi: ["केक"], kn: ["ಕೇಕ್"] } },
  { code: "rusk", name: "Rusk", aliases: ["rusk", "toast", "rusks"], category: "bakery", baseUnit: "piece",
    spoken: { te: ["రస్క్"], hi: ["रस्क", "टोस्ट"], kn: ["ರಸ್ಕ್"] } },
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
