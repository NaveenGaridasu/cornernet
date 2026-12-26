# Judge QA, Phase 1: every number, recomputed

Date: 26 Dec 2026. Sites checked: the four live sites (cornernet.pages.dev, ravi-kirana.pages.dev, green-leaf-veg.pages.dev, daily-bake-dairy.pages.dev), on the no-key run, in Chromium.
Tool: `node tools/numbers-check.mjs` (new; it changes nothing). QA only: nothing in the product was changed.

## Result in short

- 538 figures were read off the four sites and compared with values recomputed from `shops/*.config.json`. **526 match. 12 do not**; they come down to 5 defects (table at the end).
- **Every figure of the example list matches everywhere**: ₹476, ₹140, ₹132, the quotes ₹616, ₹128 and ₹186, the best split ₹748, ₹802 against ₹736, ₹66 less, ₹45 in fees avoided, "from ₹616, 5 of 9 items", ₹12 for the mint, the ₹40 and ₹20 fee rows, and the ₹46 + ₹20 that make up the ₹66.
- CornerNet and the shops agree on the example: each hand-off link opens a cart with the same lines and the same total (₹476, ₹140, ₹132; together ₹748). The "one kirana first" way was also put together on the shops' own pages: ₹616 + ₹132 + ₹54 = ₹802.
- All 67 products on the three shop pages show the price, MRP, unit price and "Better value" note that the config gives.
- A sweep of 1,049 rupee figures (every page state, the raw HTML, labels, drawings and the scripts that put text on the page) found none that is not a recomputed value.
- No console or page error on any of the four sites during the check.
- The 12 rows that do not match are **not on the example list**. They show up with other lists (a list below a shop's minimum order; a list that asks for less than a pack), in the wording of the written answer, and in two lines of shop copy.

## How the numbers were recomputed

The script does its own arithmetic. It does not call `shop-kit/js/shop-rules.js` or `basket/js/basket-rules.js`; it reads only the price data, and the item names and units from `shop-kit/js/item-vocabulary.js`.

Where the data lives (all in `shops/<shop>.config.json`, under `data`):

| What | Where | Ravi Kirana | Green Leaf | Daily Bake |
|---|---|---|---|---|
| Prices, MRPs, pack sizes, stock | `products[]` (`price` and `mrp` in paise) | 31 products | 18 products | 18 products |
| Delivery fee | `delivery.fee` | ₹25 | ₹20 | ₹15 |
| Free delivery from | `delivery.freeOver` | ₹399 | ₹99 | none |
| Minimum order | `delivery.minimumOrder` | ₹200 | none | none |
| Packing | `delivery.packing` | none | none | ₹5 |
| Slots | `delivery.slots` | 12–2, 2–4, 4–6, 6–8 pm | 7–9 am (next day), 5–7 pm | any 30 minutes, 7 am to 9 pm, 30 minutes' notice |
| Substitutes | `substitutions` | basmati → rice; chana dal → toor or moong | coriander → mint; capsicum → beans | bread → brown bread or buns; milk → curd |

The rules it applies: the cheapest in-stock pack that covers the quantity; a shop is asked only for what it stocks; an item that is out everywhere may be swapped for a shop's own substitute; delivery is free once the items reach the threshold; packing is added per order; every possible split is tried (8 for the example list) and the cheapest wins; "one kirana first" starts at the shop with the most items, then fills the gaps; the like-for-like figure takes the substitute out and works the fees out again. The clock is the demo clock (Sat 2:00 pm) and "need it by" is 7 pm.

## Recomputed values (example list)

- Ravi Kirana Stores quote for toor-dal, rice, onion, potato, eggs: items ₹616, delivery free, packing none, total ₹616
- Green Leaf Vegetables quote for onion, tomato, potato, coriander: items ₹128 (out today: coriander, substitute mint ₹12), delivery free, packing none, total ₹128
- Daily Bake & Dairy quote for milk, eggs, bread: items ₹166, delivery ₹15, packing ₹5, total ₹186
- Splits tried: 8. Best: ₹748 from 3 shops: Ravi Kirana Stores ₹476 (items ₹476, delivery free, packing none, slot 2–4 pm); Green Leaf Vegetables ₹140 (items ₹140, delivery free, packing none, slot 5–7 pm); Daily Bake & Dairy ₹132 (items ₹112, delivery ₹15, packing ₹5, slot 2:30 pm–3 pm)
- One kirana first: ₹802 for 8 items: Ravi Kirana Stores ₹616 + Green Leaf Vegetables ₹54 + Daily Bake & Dairy ₹132
- Same 8 items in the split: ₹736; ₹66 less; substitute on top ₹12; fees avoided ₹45
- One shop only: Ravi Kirana Stores ₹616 for 5; Green Leaf Vegetables ₹128 for 3; Daily Bake & Dairy ₹186 for 3

## Every figure: 538 checked, 12 do not match

| # | Site | Where | Shown | Recomputed | Match |
|---|---|---|---|---|---|
| 1 | Ravi Kirana Stores | page text: free delivery threshold, stated 1 time | ₹399 | ₹399 | yes |
| 2 | Ravi Kirana Stores | page text: free delivery threshold, stated 3 times | ₹399 | ₹399 | yes |
| 3 | Ravi Kirana Stores | page text: minimum order, stated 5 times | ₹200 | ₹200 | yes |
| 4 | Ravi Kirana Stores | page text: delivery fee, stated 2 times | ₹25 | ₹25 | yes |
| 5 | Ravi Kirana Stores | raw HTML (head and body): free delivery threshold, stated 1 time | ₹399 | ₹399 | yes |
| 6 | Ravi Kirana Stores | raw HTML (head and body): free delivery threshold, stated 1 time | ₹399 | ₹399 | yes |
| 7 | Ravi Kirana Stores | raw HTML (head and body): minimum order, stated 3 times | ₹200 | ₹200 | yes |
| 8 | Ravi Kirana Stores | shops/ravi.config.json policies and pitch: free delivery threshold, stated 1 time | ₹399 | ₹399 | yes |
| 9 | Ravi Kirana Stores | shops/ravi.config.json policies and pitch: minimum order, stated 2 times | ₹200 | ₹200 | yes |
| 10 | Ravi Kirana Stores | shops/ravi.config.json policies and pitch: delivery fee, stated 1 time | ₹25 | ₹25 | yes |
| 11 | Ravi Kirana Stores | shops/ravi.config.json note on RK-102 Sona masoori rice 10 kg: "Bigger pack, ₹56/kg" | ₹56 | each one of ₹59, ₹56 | yes |
| 12 | Ravi Kirana Stores | shops/ravi.config.json note on RK-121 Toor dal 1 kg: "Loose, weighed. ₹139/kg vs ₹156/kg for 500 g" | ₹139 ₹156 | each one of ₹156, ₹139 | yes |
| 13 | Ravi Kirana Stores | shops/ravi.config.json note on RK-131 Sunflower oil 5 L: "Jar, ₹130/L" | ₹130 | each one of ₹138, ₹130 | yes |
| 14 | Ravi Kirana Stores | shops/ravi.config.json note on RK-151 Strong tea powder 500 g: "₹510/kg vs ₹540/kg for 250 g" | ₹510 ₹540 | each one of ₹540, ₹510 | yes |
| 15 | Ravi Kirana Stores | shops/ravi.config.json note on RK-190 Eggs 6 eggs: "Tray of 6, ₹7 each. Few left today" | ₹7 | each one of ₹7 | yes |
| 16 | Ravi Kirana Stores | staples tab: Sona masoori rice 5 kg (RK-101) price | ₹295 | ₹295 | yes |
| 17 | Ravi Kirana Stores | staples tab: Sona masoori rice (RK-101) MRP | ₹320 | ₹320 | yes |
| 18 | Ravi Kirana Stores | staples tab: Sona masoori rice (RK-101) unit price | ₹59/kg | ₹59/kg | yes |
| 19 | Ravi Kirana Stores | staples tab: Sona masoori rice pack button 5 kg (RK-101) | ₹295 · ₹59/kg | ₹295 · ₹59/kg | yes |
| 20 | Ravi Kirana Stores | staples tab: Sona masoori rice pack button 10 kg (RK-102) | ₹560 · ₹56/kg | ₹560 · ₹56/kg | yes |
| 21 | Ravi Kirana Stores | staples tab: Sona masoori rice 10 kg "Better value" is on the cheapest pack per unit | RK-102 | RK-102 | yes |
| 22 | Ravi Kirana Stores | staples tab: Sona masoori rice 10 kg "Better value" note | ₹3 | ₹3 | yes |
| 23 | Ravi Kirana Stores | staples tab: Basmati rice 1 kg (RK-103) price | ₹125 | ₹125 | yes |
| 24 | Ravi Kirana Stores | staples tab: Basmati rice (RK-103) MRP | ₹140 | ₹140 | yes |
| 25 | Ravi Kirana Stores | staples tab: Basmati rice (RK-103) unit price | ₹125/kg | ₹125/kg | yes |
| 26 | Ravi Kirana Stores | staples tab: Chakki atta 5 kg (RK-110) price | ₹245 | ₹245 | yes |
| 27 | Ravi Kirana Stores | staples tab: Chakki atta (RK-110) MRP | ₹275 | ₹275 | yes |
| 28 | Ravi Kirana Stores | staples tab: Chakki atta (RK-110) unit price | ₹49/kg | ₹49/kg | yes |
| 29 | Ravi Kirana Stores | staples tab: Chakki atta pack button 5 kg (RK-110) | ₹245 · ₹49/kg | ₹245 · ₹49/kg | yes |
| 30 | Ravi Kirana Stores | staples tab: Chakki atta 5 kg "Better value" is on the cheapest pack per unit | RK-110 | RK-110 | yes |
| 31 | Ravi Kirana Stores | staples tab: Chakki atta 5 kg "Better value" note | ₹6 | ₹6 | yes |
| 32 | Ravi Kirana Stores | staples tab: Chakki atta pack button 1 kg (RK-111) | ₹55 · ₹55/kg | ₹55 · ₹55/kg | yes |
| 33 | Ravi Kirana Stores | staples tab: Toor dal 500 g (RK-120) price | ₹78 | ₹78 | yes |
| 34 | Ravi Kirana Stores | staples tab: Toor dal (RK-120) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 35 | Ravi Kirana Stores | staples tab: Toor dal (RK-120) unit price | ₹156/kg | ₹156/kg | yes |
| 36 | Ravi Kirana Stores | staples tab: Toor dal pack button 500 g (RK-120) | ₹78 · ₹156/kg | ₹78 · ₹156/kg | yes |
| 37 | Ravi Kirana Stores | staples tab: Toor dal pack button 1 kg (RK-121) | ₹139 · ₹139/kg | ₹139 · ₹139/kg | yes |
| 38 | Ravi Kirana Stores | staples tab: Toor dal 1 kg "Better value" is on the cheapest pack per unit | RK-121 | RK-121 | yes |
| 39 | Ravi Kirana Stores | staples tab: Toor dal 1 kg "Better value" note | ₹17 | ₹17 | yes |
| 40 | Ravi Kirana Stores | staples tab: Moong dal 500 g (RK-122) price | ₹72 | ₹72 | yes |
| 41 | Ravi Kirana Stores | staples tab: Moong dal (RK-122) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 42 | Ravi Kirana Stores | staples tab: Moong dal (RK-122) unit price | ₹144/kg | ₹144/kg | yes |
| 43 | Ravi Kirana Stores | staples tab: Chana dal 500 g (RK-123) price | ₹46 | ₹46 | yes |
| 44 | Ravi Kirana Stores | staples tab: Chana dal (RK-123) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 45 | Ravi Kirana Stores | staples tab: Chana dal (RK-123) unit price | ₹92/kg | ₹92/kg | yes |
| 46 | Ravi Kirana Stores | staples tab: Bombay rava 1 kg (RK-124) price | ₹52 | ₹52 | yes |
| 47 | Ravi Kirana Stores | staples tab: Bombay rava (RK-124) MRP | ₹58 | ₹58 | yes |
| 48 | Ravi Kirana Stores | staples tab: Bombay rava (RK-124) unit price | ₹52/kg | ₹52/kg | yes |
| 49 | Ravi Kirana Stores | staples tab: Thick poha 500 g (RK-125) price | ₹32 | ₹32 | yes |
| 50 | Ravi Kirana Stores | staples tab: Thick poha (RK-125) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 51 | Ravi Kirana Stores | staples tab: Thick poha (RK-125) unit price | ₹64/kg | ₹64/kg | yes |
| 52 | Ravi Kirana Stores | oil tab: Sunflower oil 1 L (RK-130) price | ₹138 | ₹138 | yes |
| 53 | Ravi Kirana Stores | oil tab: Sunflower oil (RK-130) MRP | ₹155 | ₹155 | yes |
| 54 | Ravi Kirana Stores | oil tab: Sunflower oil (RK-130) unit price | ₹138/L | ₹138/L | yes |
| 55 | Ravi Kirana Stores | oil tab: Sunflower oil pack button 1 L (RK-130) | ₹138 · ₹138/L | ₹138 · ₹138/L | yes |
| 56 | Ravi Kirana Stores | oil tab: Sunflower oil pack button 5 L (RK-131) | ₹650 · ₹130/L | ₹650 · ₹130/L | yes |
| 57 | Ravi Kirana Stores | oil tab: Sunflower oil 5 L "Better value" is on the cheapest pack per unit | RK-131 | RK-131 | yes |
| 58 | Ravi Kirana Stores | oil tab: Sunflower oil 5 L "Better value" note | ₹8 | ₹8 | yes |
| 59 | Ravi Kirana Stores | oil tab: Groundnut oil 1 L (RK-132) price | ₹195 | ₹195 | yes |
| 60 | Ravi Kirana Stores | oil tab: Groundnut oil (RK-132) MRP | ₹210 | ₹210 | yes |
| 61 | Ravi Kirana Stores | oil tab: Groundnut oil (RK-132) unit price | ₹195/L | ₹195/L | yes |
| 62 | Ravi Kirana Stores | spices tab: Iodised salt 1 kg (RK-141) price | ₹24 | ₹24 | yes |
| 63 | Ravi Kirana Stores | spices tab: Iodised salt (RK-141) MRP | ₹28 | ₹28 | yes |
| 64 | Ravi Kirana Stores | spices tab: Iodised salt (RK-141) unit price | ₹24/kg | ₹24/kg | yes |
| 65 | Ravi Kirana Stores | spices tab: Turmeric powder 200 g (RK-142) price | ₹58 | ₹58 | yes |
| 66 | Ravi Kirana Stores | spices tab: Turmeric powder (RK-142) MRP | ₹65 | ₹65 | yes |
| 67 | Ravi Kirana Stores | spices tab: Turmeric powder (RK-142) unit price | ₹290/kg | ₹290/kg | yes |
| 68 | Ravi Kirana Stores | spices tab: Red chilli powder 200 g (RK-143) price | ₹72 | ₹72 | yes |
| 69 | Ravi Kirana Stores | spices tab: Red chilli powder (RK-143) MRP | ₹80 | ₹80 | yes |
| 70 | Ravi Kirana Stores | spices tab: Red chilli powder (RK-143) unit price | ₹360/kg | ₹360/kg | yes |
| 71 | Ravi Kirana Stores | spices tab: Mustard seeds 200 g (RK-144) price | ₹28 | ₹28 | yes |
| 72 | Ravi Kirana Stores | spices tab: Mustard seeds (RK-144) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 73 | Ravi Kirana Stores | spices tab: Mustard seeds (RK-144) unit price | ₹140/kg | ₹140/kg | yes |
| 74 | Ravi Kirana Stores | spices tab: Cumin seeds 100 g (RK-145) price | ₹45 | ₹45 | yes |
| 75 | Ravi Kirana Stores | spices tab: Cumin seeds (RK-145) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 76 | Ravi Kirana Stores | spices tab: Cumin seeds (RK-145) unit price | ₹450/kg | ₹450/kg | yes |
| 77 | Ravi Kirana Stores | beverages tab: Sugar 1 kg (RK-140) price | ₹46 | ₹46 | yes |
| 78 | Ravi Kirana Stores | beverages tab: Sugar (RK-140) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 79 | Ravi Kirana Stores | beverages tab: Sugar (RK-140) unit price | ₹46/kg | ₹46/kg | yes |
| 80 | Ravi Kirana Stores | beverages tab: Strong tea powder 250 g (RK-150) price | ₹135 | ₹135 | yes |
| 81 | Ravi Kirana Stores | beverages tab: Strong tea powder (RK-150) MRP | ₹150 | ₹150 | yes |
| 82 | Ravi Kirana Stores | beverages tab: Strong tea powder (RK-150) unit price | ₹540/kg | ₹540/kg | yes |
| 83 | Ravi Kirana Stores | beverages tab: Strong tea powder pack button 250 g (RK-150) | ₹135 · ₹540/kg | ₹135 · ₹540/kg | yes |
| 84 | Ravi Kirana Stores | beverages tab: Strong tea powder pack button 500 g (RK-151) | ₹255 · ₹510/kg | ₹255 · ₹510/kg | yes |
| 85 | Ravi Kirana Stores | beverages tab: Strong tea powder 500 g "Better value" is on the cheapest pack per unit | RK-151 | RK-151 | yes |
| 86 | Ravi Kirana Stores | beverages tab: Strong tea powder 500 g "Better value" note | ₹30 | ₹30 | yes |
| 87 | Ravi Kirana Stores | beverages tab: Filter coffee powder 200 g (RK-152) price | ₹110 | ₹110 | yes |
| 88 | Ravi Kirana Stores | beverages tab: Filter coffee powder (RK-152) MRP | ₹120 | ₹120 | yes |
| 89 | Ravi Kirana Stores | beverages tab: Filter coffee powder (RK-152) unit price | ₹550/kg | ₹550/kg | yes |
| 90 | Ravi Kirana Stores | snacks tab: Glucose biscuits 1 piece (RK-160) price | ₹30 | ₹30 | yes |
| 91 | Ravi Kirana Stores | snacks tab: Glucose biscuits (RK-160) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 92 | Ravi Kirana Stores | snacks tab: Glucose biscuits (RK-160) unit price | ₹30 each | ₹30 each | yes |
| 93 | Ravi Kirana Stores | snacks tab: Khara mixture 250 g (RK-161) price | ₹55 | ₹55 | yes |
| 94 | Ravi Kirana Stores | snacks tab: Khara mixture (RK-161) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 95 | Ravi Kirana Stores | snacks tab: Khara mixture (RK-161) unit price | ₹220/kg | ₹220/kg | yes |
| 96 | Ravi Kirana Stores | household tab: Bath soap 4 pieces (RK-170) price | ₹120 | ₹120 | yes |
| 97 | Ravi Kirana Stores | household tab: Bath soap (RK-170) MRP | ₹140 | ₹140 | yes |
| 98 | Ravi Kirana Stores | household tab: Bath soap (RK-170) unit price | ₹30 each | ₹30 each | yes |
| 99 | Ravi Kirana Stores | household tab: Detergent powder 1 kg (RK-171) price | ₹95 | ₹95 | yes |
| 100 | Ravi Kirana Stores | household tab: Detergent powder (RK-171) MRP | ₹110 | ₹110 | yes |
| 101 | Ravi Kirana Stores | household tab: Detergent powder (RK-171) unit price | ₹95/kg | ₹95/kg | yes |
| 102 | Ravi Kirana Stores | household tab: Dishwash bar 1 piece (RK-172) price | ₹20 | ₹20 | yes |
| 103 | Ravi Kirana Stores | household tab: Dishwash bar (RK-172) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 104 | Ravi Kirana Stores | household tab: Dishwash bar (RK-172) unit price | ₹20 each | ₹20 each | yes |
| 105 | Ravi Kirana Stores | vegetables tab: Onion 1 kg (RK-180) price | ₹48 | ₹48 | yes |
| 106 | Ravi Kirana Stores | vegetables tab: Onion (RK-180) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 107 | Ravi Kirana Stores | vegetables tab: Onion (RK-180) unit price | ₹48/kg | ₹48/kg | yes |
| 108 | Ravi Kirana Stores | vegetables tab: Potato 1 kg (RK-181) price | ₹44 | ₹44 | yes |
| 109 | Ravi Kirana Stores | vegetables tab: Potato (RK-181) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 110 | Ravi Kirana Stores | vegetables tab: Potato (RK-181) unit price | ₹44/kg | ₹44/kg | yes |
| 111 | Ravi Kirana Stores | eggs tab: Eggs 6 eggs (RK-190) price | ₹42 | ₹42 | yes |
| 112 | Ravi Kirana Stores | eggs tab: Eggs (RK-190) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 113 | Ravi Kirana Stores | eggs tab: Eggs (RK-190) unit price | ₹7 each | ₹7 each | yes |
| 114 | Ravi Kirana Stores | products in the config that the page shows a price for | 31 of 31 | 31 of 31 | yes |
| 115 | Green Leaf Vegetables | page text: free delivery threshold, stated 3 times | ₹99 | ₹99 | yes |
| 116 | Green Leaf Vegetables | page text: free delivery threshold, stated 3 times | ₹99 | ₹99 | yes |
| 117 | Green Leaf Vegetables | page text: delivery fee, stated 2 times | ₹20 | ₹20 | yes |
| 118 | Green Leaf Vegetables | raw HTML (head and body): free delivery threshold, stated 3 times | ₹99 | ₹99 | yes |
| 119 | Green Leaf Vegetables | raw HTML (head and body): free delivery threshold, stated 1 time | ₹99 | ₹99 | yes |
| 120 | Green Leaf Vegetables | shops/greenleaf.config.json policies and pitch: free delivery threshold, stated 1 time | ₹99 | ₹99 | yes |
| 121 | Green Leaf Vegetables | shops/greenleaf.config.json policies and pitch: free delivery threshold, stated 1 time | ₹99 | ₹99 | yes |
| 122 | Green Leaf Vegetables | shops/greenleaf.config.json policies and pitch: delivery fee, stated 1 time | ₹20 | ₹20 | yes |
| 123 | Green Leaf Vegetables | shops/greenleaf.config.json note on GL-11 Lemon 4 pieces: "₹5 each" | ₹5 | each one of ₹5 | yes |
| 124 | Green Leaf Vegetables | shops/greenleaf.config.json note on GL-30 Elaichi banana 12 pieces: "Dozen, ₹4 each" | ₹4 | each one of ₹4 | yes |
| 125 | Green Leaf Vegetables | vegetables tab: Onion 1 kg (GL-01) price | ₹32 | ₹32 | yes |
| 126 | Green Leaf Vegetables | vegetables tab: Onion (GL-01) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 127 | Green Leaf Vegetables | vegetables tab: Onion (GL-01) unit price | ₹32/kg | ₹32/kg | yes |
| 128 | Green Leaf Vegetables | vegetables tab: Tomato (hybrid) 1 kg (GL-02) price | ₹34 | ₹34 | yes |
| 129 | Green Leaf Vegetables | vegetables tab: Tomato (hybrid) (GL-02) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 130 | Green Leaf Vegetables | vegetables tab: Tomato (hybrid) (GL-02) unit price | ₹34/kg | ₹34/kg | yes |
| 131 | Green Leaf Vegetables | vegetables tab: Potato 1 kg (GL-03) price | ₹30 | ₹30 | yes |
| 132 | Green Leaf Vegetables | vegetables tab: Potato (GL-03) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 133 | Green Leaf Vegetables | vegetables tab: Potato (GL-03) unit price | ₹30/kg | ₹30/kg | yes |
| 134 | Green Leaf Vegetables | vegetables tab: Ooty carrot 500 g (GL-04) price | ₹25 | ₹25 | yes |
| 135 | Green Leaf Vegetables | vegetables tab: Ooty carrot (GL-04) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 136 | Green Leaf Vegetables | vegetables tab: Ooty carrot (GL-04) unit price | ₹50/kg | ₹50/kg | yes |
| 137 | Green Leaf Vegetables | vegetables tab: French beans 500 g (GL-05) price | ₹35 | ₹35 | yes |
| 138 | Green Leaf Vegetables | vegetables tab: French beans (GL-05) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 139 | Green Leaf Vegetables | vegetables tab: French beans (GL-05) unit price | ₹70/kg | ₹70/kg | yes |
| 140 | Green Leaf Vegetables | vegetables tab: Cucumber 500 g (GL-06) price | ₹18 | ₹18 | yes |
| 141 | Green Leaf Vegetables | vegetables tab: Cucumber (GL-06) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 142 | Green Leaf Vegetables | vegetables tab: Cucumber (GL-06) unit price | ₹36/kg | ₹36/kg | yes |
| 143 | Green Leaf Vegetables | vegetables tab: Green capsicum 500 g (GL-07) price | ₹30 | ₹30 | yes |
| 144 | Green Leaf Vegetables | vegetables tab: Green capsicum (GL-07) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 145 | Green Leaf Vegetables | vegetables tab: Green capsicum (GL-07) unit price | ₹60/kg | ₹60/kg | yes |
| 146 | Green Leaf Vegetables | vegetables tab: Ginger 100 g (GL-08) price | ₹12 | ₹12 | yes |
| 147 | Green Leaf Vegetables | vegetables tab: Ginger (GL-08) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 148 | Green Leaf Vegetables | vegetables tab: Ginger (GL-08) unit price | ₹120/kg | ₹120/kg | yes |
| 149 | Green Leaf Vegetables | vegetables tab: Garlic 250 g (GL-09) price | ₹45 | ₹45 | yes |
| 150 | Green Leaf Vegetables | vegetables tab: Garlic (GL-09) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 151 | Green Leaf Vegetables | vegetables tab: Garlic (GL-09) unit price | ₹180/kg | ₹180/kg | yes |
| 152 | Green Leaf Vegetables | vegetables tab: Green chilli 100 g (GL-10) price | ₹8 | ₹8 | yes |
| 153 | Green Leaf Vegetables | vegetables tab: Green chilli (GL-10) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 154 | Green Leaf Vegetables | vegetables tab: Green chilli (GL-10) unit price | ₹80/kg | ₹80/kg | yes |
| 155 | Green Leaf Vegetables | vegetables tab: Lemon 4 pieces (GL-11) price | ₹20 | ₹20 | yes |
| 156 | Green Leaf Vegetables | vegetables tab: Lemon (GL-11) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 157 | Green Leaf Vegetables | vegetables tab: Lemon (GL-11) unit price | ₹5 each | ₹5 each | yes |
| 158 | Green Leaf Vegetables | herbs tab: Coriander 1 bunch (GL-20) price | ₹15 | ₹15 | yes |
| 159 | Green Leaf Vegetables | herbs tab: Coriander (GL-20) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 160 | Green Leaf Vegetables | herbs tab: Coriander (GL-20) unit price | ₹15 each | ₹15 each | yes |
| 161 | Green Leaf Vegetables | herbs tab: Mint 1 bunch (GL-21) price | ₹12 | ₹12 | yes |
| 162 | Green Leaf Vegetables | herbs tab: Mint (GL-21) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 163 | Green Leaf Vegetables | herbs tab: Mint (GL-21) unit price | ₹12 each | ₹12 each | yes |
| 164 | Green Leaf Vegetables | herbs tab: Curry leaves 1 bunch (GL-22) price | ₹8 | ₹8 | yes |
| 165 | Green Leaf Vegetables | herbs tab: Curry leaves (GL-22) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 166 | Green Leaf Vegetables | herbs tab: Curry leaves (GL-22) unit price | ₹8 each | ₹8 each | yes |
| 167 | Green Leaf Vegetables | herbs tab: Spinach (palak) 1 bunch (GL-23) price | ₹20 | ₹20 | yes |
| 168 | Green Leaf Vegetables | herbs tab: Spinach (palak) (GL-23) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 169 | Green Leaf Vegetables | herbs tab: Spinach (palak) (GL-23) unit price | ₹20 each | ₹20 each | yes |
| 170 | Green Leaf Vegetables | fruit tab: Elaichi banana 12 pieces (GL-30) price | ₹48 | ₹48 | yes |
| 171 | Green Leaf Vegetables | fruit tab: Elaichi banana (GL-30) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 172 | Green Leaf Vegetables | fruit tab: Elaichi banana (GL-30) unit price | ₹4 each | ₹4 each | yes |
| 173 | Green Leaf Vegetables | fruit tab: Shimla apple 1 kg (GL-31) price | ₹160 | ₹160 | yes |
| 174 | Green Leaf Vegetables | fruit tab: Shimla apple (GL-31) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 175 | Green Leaf Vegetables | fruit tab: Shimla apple (GL-31) unit price | ₹160/kg | ₹160/kg | yes |
| 176 | Green Leaf Vegetables | fruit tab: Papaya (medium) 1 piece (GL-32) price | ₹45 | ₹45 | yes |
| 177 | Green Leaf Vegetables | fruit tab: Papaya (medium) (GL-32) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 178 | Green Leaf Vegetables | fruit tab: Papaya (medium) (GL-32) unit price | ₹45 each | ₹45 each | yes |
| 179 | Green Leaf Vegetables | products in the config that the page shows a price for | 18 of 18 | 18 of 18 | yes |
| 180 | Daily Bake & Dairy | page text: delivery fee, stated 2 times | ₹15 | ₹15 | yes |
| 181 | Daily Bake & Dairy | page text: packing, stated 2 times | ₹5 | ₹5 | yes |
| 182 | Daily Bake & Dairy | shops/dailybake.config.json policies and pitch: delivery fee, stated 1 time | ₹15 | ₹15 | yes |
| 183 | Daily Bake & Dairy | shops/dailybake.config.json policies and pitch: packing, stated 1 time | ₹5 | ₹5 | yes |
| 184 | Daily Bake & Dairy | shops/dailybake.config.json note on DB-02 Toned milk 1 L: "Pouch, ₹64/L vs ₹66/L for 500 ml" | ₹64 ₹66 | each one of ₹66, ₹64, ₹76 | yes |
| 185 | Daily Bake & Dairy | shops/dailybake.config.json note on DB-10 Farm eggs 6 eggs: "₹9 each" | ₹9 | each one of ₹9, ₹8.50 | yes |
| 186 | Daily Bake & Dairy | shops/dailybake.config.json note on DB-11 Farm eggs 12 eggs: "₹8.50 each" | ₹8.50 | each one of ₹9, ₹8.50 | yes |
| 187 | Daily Bake & Dairy | shops/dailybake.config.json note on DB-22 Soft buns 6 pieces: "Pack of 6, ₹6 each" | ₹6 | each one of ₹6 | yes |
| 188 | Daily Bake & Dairy | shops/dailybake.config.json note on DB-30 Sugar 1 kg: "Packed. ₹6 more than Ravi's, but here within the hour" | ₹6 | ₹6 | yes |
| 189 | Daily Bake & Dairy | dairy tab: Toned milk 500 ml (DB-01) price | ₹33 | ₹33 | yes |
| 190 | Daily Bake & Dairy | dairy tab: Toned milk (DB-01) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 191 | Daily Bake & Dairy | dairy tab: Toned milk (DB-01) unit price | ₹66/L | ₹66/L | yes |
| 192 | Daily Bake & Dairy | dairy tab: Toned milk pack button 500 ml (DB-01) | ₹33 · ₹66/L | ₹33 · ₹66/L | yes |
| 193 | Daily Bake & Dairy | dairy tab: Toned milk pack button 1 L (DB-02) | ₹64 · ₹64/L | ₹64 · ₹64/L | yes |
| 194 | Daily Bake & Dairy | dairy tab: Toned milk 1 L "Better value" is on the cheapest pack per unit | DB-02 | DB-02 | yes |
| 195 | Daily Bake & Dairy | dairy tab: Toned milk 1 L "Better value" note | ₹2 | ₹2 | yes |
| 196 | Daily Bake & Dairy | dairy tab: Full cream milk pack button 1 L (DB-03) | ₹76 · ₹76/L | ₹76 · ₹76/L | yes |
| 197 | Daily Bake & Dairy | dairy tab: Set curd 400 g (DB-04) price | ₹35 | ₹35 | yes |
| 198 | Daily Bake & Dairy | dairy tab: Set curd (DB-04) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 199 | Daily Bake & Dairy | dairy tab: Set curd (DB-04) unit price | ₹87.50/kg | ₹87.50/kg | yes |
| 200 | Daily Bake & Dairy | dairy tab: Fresh paneer 200 g (DB-05) price | ₹85 | ₹85 | yes |
| 201 | Daily Bake & Dairy | dairy tab: Fresh paneer (DB-05) MRP | ₹90 | ₹90 | yes |
| 202 | Daily Bake & Dairy | dairy tab: Fresh paneer (DB-05) unit price | ₹425/kg | ₹425/kg | yes |
| 203 | Daily Bake & Dairy | dairy tab: Salted butter 100 g (DB-06) price | ₹58 | ₹58 | yes |
| 204 | Daily Bake & Dairy | dairy tab: Salted butter (DB-06) MRP | ₹60 | ₹60 | yes |
| 205 | Daily Bake & Dairy | dairy tab: Salted butter (DB-06) unit price | ₹580/kg | ₹580/kg | yes |
| 206 | Daily Bake & Dairy | dairy tab: Cheese slices 200 g (DB-07) price | ₹120 | ₹120 | yes |
| 207 | Daily Bake & Dairy | dairy tab: Cheese slices (DB-07) MRP | ₹130 | ₹130 | yes |
| 208 | Daily Bake & Dairy | dairy tab: Cheese slices (DB-07) unit price | ₹600/kg | ₹600/kg | yes |
| 209 | Daily Bake & Dairy | dairy tab: Cow ghee 500 ml (DB-08) price | ₹330 | ₹330 | yes |
| 210 | Daily Bake & Dairy | dairy tab: Cow ghee (DB-08) MRP | ₹345 | ₹345 | yes |
| 211 | Daily Bake & Dairy | dairy tab: Cow ghee (DB-08) unit price | ₹660/L | ₹660/L | yes |
| 212 | Daily Bake & Dairy | eggs tab: Farm eggs 6 eggs (DB-10) price | ₹54 | ₹54 | yes |
| 213 | Daily Bake & Dairy | eggs tab: Farm eggs (DB-10) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 214 | Daily Bake & Dairy | eggs tab: Farm eggs (DB-10) unit price | ₹9 each | ₹9 each | yes |
| 215 | Daily Bake & Dairy | eggs tab: Farm eggs pack button 6 eggs (DB-10) | ₹54 · ₹9 each | ₹54 · ₹9 each | yes |
| 216 | Daily Bake & Dairy | eggs tab: Farm eggs pack button 12 eggs (DB-11) | ₹102 · ₹8.50 each | ₹102 · ₹8.50 each | yes |
| 217 | Daily Bake & Dairy | eggs tab: Farm eggs 12 eggs "Better value" is on the cheapest pack per unit | DB-11 | DB-11 | yes |
| 218 | Daily Bake & Dairy | eggs tab: Farm eggs 12 eggs "Better value" note | ₹0.50 | ₹0.50 | yes |
| 219 | Daily Bake & Dairy | bakery tab: White sandwich bread 1 loaf (DB-20) price | ₹48 | ₹48 | yes |
| 220 | Daily Bake & Dairy | bakery tab: White sandwich bread (DB-20) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 221 | Daily Bake & Dairy | bakery tab: White sandwich bread (DB-20) unit price | ₹48 each | ₹48 each | yes |
| 222 | Daily Bake & Dairy | bakery tab: Brown bread 1 loaf (DB-21) price | ₹52 | ₹52 | yes |
| 223 | Daily Bake & Dairy | bakery tab: Brown bread (DB-21) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 224 | Daily Bake & Dairy | bakery tab: Brown bread (DB-21) unit price | ₹52 each | ₹52 each | yes |
| 225 | Daily Bake & Dairy | bakery tab: Soft buns 6 pieces (DB-22) price | ₹36 | ₹36 | yes |
| 226 | Daily Bake & Dairy | bakery tab: Soft buns (DB-22) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 227 | Daily Bake & Dairy | bakery tab: Soft buns (DB-22) unit price | ₹6 each | ₹6 each | yes |
| 228 | Daily Bake & Dairy | bakery tab: Milk rusk 1 piece (DB-23) price | ₹60 | ₹60 | yes |
| 229 | Daily Bake & Dairy | bakery tab: Milk rusk (DB-23) MRP | ₹65 | ₹65 | yes |
| 230 | Daily Bake & Dairy | bakery tab: Milk rusk (DB-23) unit price | ₹60 each | ₹60 each | yes |
| 231 | Daily Bake & Dairy | bakery tab: Chocolate tea cake 1 piece (DB-24) price | ₹260 | ₹260 | yes |
| 232 | Daily Bake & Dairy | bakery tab: Chocolate tea cake (DB-24) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 233 | Daily Bake & Dairy | bakery tab: Chocolate tea cake (DB-24) unit price | ₹260 each | ₹260 each | yes |
| 234 | Daily Bake & Dairy | beverages tab: Sugar 1 kg (DB-30) price | ₹52 | ₹52 | yes |
| 235 | Daily Bake & Dairy | beverages tab: Sugar (DB-30) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 236 | Daily Bake & Dairy | beverages tab: Sugar (DB-30) unit price | ₹52/kg | ₹52/kg | yes |
| 237 | Daily Bake & Dairy | beverages tab: Tea powder 250 g (DB-31) price | ₹150 | ₹150 | yes |
| 238 | Daily Bake & Dairy | beverages tab: Tea powder (DB-31) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 239 | Daily Bake & Dairy | beverages tab: Tea powder (DB-31) unit price | ₹600/kg | ₹600/kg | yes |
| 240 | Daily Bake & Dairy | beverages tab: Filter coffee powder 200 g (DB-32) price | ₹120 | ₹120 | yes |
| 241 | Daily Bake & Dairy | beverages tab: Filter coffee powder (DB-32) MRP | (not shown) | (not shown: price is the MRP) | yes |
| 242 | Daily Bake & Dairy | beverages tab: Filter coffee powder (DB-32) unit price | ₹600/kg | ₹600/kg | yes |
| 243 | Daily Bake & Dairy | products in the config that the page shows a price for | 18 of 18 | 18 of 18 | yes |
| 244 | Ravi Kirana Stores | "Cheapest staples": tea (beverages) against the other shops | Ravi's ₹510/kg, Daily Bake ₹600/kg | Ravi's is the cheapest | yes |
| 245 | Daily Bake & Dairy | "Slightly pricier": tea against the other shops | Ravi's ₹510/kg, Daily Bake ₹600/kg | Daily Bake is the dearer one | yes |
| 246 | Ravi Kirana Stores | "Cheapest staples": coffee (beverages) against the other shops | Ravi's ₹550/kg, Daily Bake ₹600/kg | Ravi's is the cheapest | yes |
| 247 | Daily Bake & Dairy | "Slightly pricier": coffee against the other shops | Ravi's ₹550/kg, Daily Bake ₹600/kg | Daily Bake is the dearer one | yes |
| 248 | Ravi Kirana Stores | "Cheapest staples": sugar (beverages) against the other shops | Ravi's ₹46/kg, Daily Bake ₹52/kg | Ravi's is the cheapest | yes |
| 249 | Daily Bake & Dairy | "Slightly pricier": sugar against the other shops | Ravi's ₹46/kg, Daily Bake ₹52/kg | Daily Bake is the dearer one | yes |
| 250 | Ravi Kirana Stores | shop description says onion is "pricier than the market" at Ravi's | Ravi's ₹48/kg, Green Leaf ₹32/kg | Ravi's is the dearer one | yes |
| 251 | Ravi Kirana Stores | shop description says potato is "pricier than the market" at Ravi's | Ravi's ₹44/kg, Green Leaf ₹30/kg | Ravi's is the dearer one | yes |
| 252 | Ravi Kirana Stores | shop description says eggs is "pricier than the market" at Ravi's | Ravi's ₹7 each, Daily Bake ₹8.50 each | Ravi's is the dearer one | **NO** |
| 253 | Daily Bake & Dairy | "Slightly pricier": eggs against the other shops | Ravi's ₹7 each, Daily Bake ₹8.50 each | Daily Bake is the dearer one | yes |
| 254 | Daily Bake & Dairy | note "At MRP" on DB-31 Tea powder | price ₹150, MRP ₹150 | price equals MRP | yes |
| 255 | Daily Bake & Dairy | note "At MRP" on DB-32 Filter coffee powder | price ₹120, MRP ₹120 | price equals MRP | yes |
| 256 | CornerNet | hero, shop card 1 (Ravi's) | ₹476 | ₹476 | yes |
| 257 | CornerNet | hero, shop card 2 (Green Leaf) | ₹140 | ₹140 | yes |
| 258 | CornerNet | hero, shop card 3 (Daily Bake) | ₹132 | ₹132 | yes |
| 259 | CornerNet | hero ticket, You pay | ₹748 | ₹748 | yes |
| 260 | CornerNet | hero ticket, data-count (the number the count-up ends on) | 748 | 748 | yes |
| 261 | CornerNet | hero ticket, saving line | ₹66 | ₹66 | yes |
| 262 | CornerNet | hero ticket, saving line wording | ₹66 less for the same 8 items | ₹66 less for the same 8 items | yes |
| 263 | CornerNet | hero ticket, coloured bar proportions | 476 : 140 : 132 | 476 : 140 : 132 | yes |
| 264 | CornerNet | The difference, heading | ₹802 ₹736 | ₹802 ₹736 | yes |
| 265 | CornerNet | The difference, lead line | ₹802 ₹736 ₹66 ₹748 | ₹802 ₹736 ₹66 ₹748 | yes |
| 266 | CornerNet | old-way receipt, row 1 (Ravi's: dal, rice, eggs) | ₹476 | ₹476 | yes |
| 267 | CornerNet | old-way receipt, row 2 (Ravi's: onion, potato) | ₹140 | ₹140 | yes |
| 268 | CornerNet | old-way receipt, row 3 (Daily Bake: milk, bread) | ₹112 | ₹112 | yes |
| 269 | CornerNet | old-way receipt, row 4 (Green Leaf: tomato) | ₹34 | ₹34 | yes |
| 270 | CornerNet | old-way receipt, row 5 (coriander) | corianderno shop has it | corianderno shop has it | yes |
| 271 | CornerNet | old-way receipt, row 6 (delivery and packing, two shops) | ₹40 | ₹40 | yes |
| 272 | CornerNet | old-way receipt, total | ₹802 | ₹802 | yes |
| 273 | CornerNet | old-way receipt, rows add up to its total | ₹802 | ₹802 | yes |
| 274 | CornerNet | CornerNet receipt, row 1 (01 Ravi's) | ₹476 | ₹476 | yes |
| 275 | CornerNet | CornerNet receipt, row 2 (02 Green Leaf: onion, tomato, potato) | ₹128 | ₹128 | yes |
| 276 | CornerNet | CornerNet receipt, row 3 (03 Daily Bake) | ₹112 | ₹112 | yes |
| 277 | CornerNet | CornerNet receipt, row 4 (delivery and packing, Daily Bake only) | ₹20 | ₹20 | yes |
| 278 | CornerNet | CornerNet receipt, row 5 (The same 8 items) | ₹736 | ₹736 | yes |
| 279 | CornerNet | CornerNet receipt, row 6 (plus mint) | ₹12 | ₹12 | yes |
| 280 | CornerNet | CornerNet receipt, You pay | ₹748 | ₹748 | yes |
| 281 | CornerNet | CornerNet receipt, note | ₹66 ₹20 | ₹66 ₹20 | yes |
| 282 | CornerNet | CornerNet receipt, stamp | ₹66 | ₹66 | yes |
| 283 | CornerNet | How it works, quote row 1 (Ravi's) | R2–4 pm₹476 | R2–4 pm₹476 | yes |
| 284 | CornerNet | How it works, quote row 2 (Green Leaf) | G5–7 pm₹140 | G5–7 pm₹140 | yes |
| 285 | CornerNet | How it works, quote row 3 (Daily Bake) | D2:30–3 pm₹132 | D2:30–3 pm₹132 | yes |
| 286 | CornerNet | How it works, You pay | ₹748 | ₹748 | yes |
| 287 | CornerNet | How it works, coloured bar proportions | 476 : 140 : 132 | 476 : 140 : 132 | yes |
| 288 | CornerNet | receipt caption: staples | ₹476 | ₹476 | yes |
| 289 | CornerNet | receipt caption: veg | ₹140 ₹94 ₹46 | ₹140 ₹94 ₹46 | yes |
| 290 | CornerNet | receipt caption: tomato | ₹34 | ₹34 | yes |
| 291 | CornerNet | receipt caption: dairy | ₹112 | ₹112 | yes |
| 292 | CornerNet | receipt caption: coriander | ₹12 | ₹12 | yes |
| 293 | CornerNet | receipt caption: delivery | ₹20 ₹20 | ₹20 ₹20 | yes |
| 294 | CornerNet | receipt caption: same | ₹736 ₹66 ₹802 | ₹736 ₹66 ₹802 | yes |
| 295 | CornerNet | the ₹66 is made of the veg saving plus Green Leaf's delivery | ₹46 + ₹20 | ₹66 | yes |
| 296 | CornerNet | run: need-it-by time used | 19:00 | 19:00 | yes |
| 297 | CornerNet | run: quote row 1, shop | Ravi Kirana Stores | Ravi Kirana Stores | yes |
| 298 | CornerNet | run: quote row 1 (Ravi Kirana Stores), total for everything it was asked | ₹616 | ₹616 | yes |
| 299 | CornerNet | run: quote row 1 (Ravi Kirana Stores) state | ask-row is-answered | ask-row is-answered | yes |
| 300 | CornerNet | run: quote row 2, shop | Green Leaf Vegetables | Green Leaf Vegetables | yes |
| 301 | CornerNet | run: quote row 2 (Green Leaf Vegetables), total for everything it was asked | ₹128 | ₹128 | yes |
| 302 | CornerNet | run: quote row 2 (Green Leaf Vegetables) state | ask-row is-answered | ask-row is-answered | yes |
| 303 | CornerNet | run: quote row 3, shop | Daily Bake & Dairy | Daily Bake & Dairy | yes |
| 304 | CornerNet | run: quote row 3 (Daily Bake & Dairy), total for everything it was asked | ₹186 | ₹186 | yes |
| 305 | CornerNet | run: quote row 3 (Daily Bake & Dairy) state | ask-row is-answered | ask-row is-answered | yes |
| 306 | CornerNet | run: winner badge | Best split · 3 shops · all by 7 pm | Best split · 3 shops · all by 7 pm | yes |
| 307 | CornerNet | run: best split total | ₹748 | ₹748 | yes |
| 308 | CornerNet | run: saving badge | ₹66 less on the same 8 items | ₹66 less on the same 8 items | yes |
| 309 | CornerNet | run: fees badge | ₹45 in fees avoided | ₹45 in fees avoided | yes |
| 310 | CornerNet | run: why line | ₹66 ₹802 ₹736 | ₹66 ₹802 ₹736 | yes |
| 311 | CornerNet | run: Items covered | 9 of 9 | 9 of 9 | yes |
| 312 | CornerNet | run: Fees you avoided | ₹45 | ₹45 | yes |
| 313 | CornerNet | run: One shop first, then filling the gaps | ₹802 for 8 of 9: Ravi Kirana Stores first, then the other shops | ₹802 for 8 of 9: Ravi Kirana Stores first, then the other shops | yes |
| 314 | CornerNet | run: How we compare | ₹802 ₹736 ₹66 ₹12 ₹748 | ₹802 ₹736 ₹66 ₹12 ₹748 | yes |
| 315 | CornerNet | run: delivery bar 1 | RRavi's: by 4 pm | RRavi's: by 4 pm | yes |
| 316 | CornerNet | run: delivery bar 2 | GGreen Leaf: by 7 pm | GGreen Leaf: by 7 pm | yes |
| 317 | CornerNet | run: delivery bar 3 | DDaily Bake: by 3 pm | DDaily Bake: by 3 pm | yes |
| 318 | CornerNet | run: "Cheapest" tab | ₹748 | ₹748 | yes |
| 319 | CornerNet | run: "Fastest" tab | ₹748 | ₹748 | yes |
| 320 | CornerNet | run: "Fewest shops" tab | ₹748 | ₹748 | yes |
| 321 | CornerNet | run: basket 1 (Ravi Kirana Stores): shop | RRavi Kirana Stores | RRavi Kirana Stores | yes |
| 322 | CornerNet | run: basket 1 (Ravi Kirana Stores): number of lines | 3 | 3 | yes |
| 323 | CornerNet | run: basket 1 (Ravi Kirana Stores): toor-dal amount | ₹139 | ₹139 | yes |
| 324 | CornerNet | run: basket 1 (Ravi Kirana Stores): toor-dal unit price | ₹139 | ₹139 | yes |
| 325 | CornerNet | run: basket 1 (Ravi Kirana Stores): toor-dal reason | Only Ravi's quoted this. | Only Ravi's quoted this. | yes |
| 326 | CornerNet | run: basket 1 (Ravi Kirana Stores): rice amount | ₹295 | ₹295 | yes |
| 327 | CornerNet | run: basket 1 (Ravi Kirana Stores): rice unit price | ₹59 | ₹59 | yes |
| 328 | CornerNet | run: basket 1 (Ravi Kirana Stores): rice reason | Only Ravi's quoted this. | Only Ravi's quoted this. | yes |
| 329 | CornerNet | run: basket 1 (Ravi Kirana Stores): eggs amount | ₹42 | ₹42 | yes |
| 330 | CornerNet | run: basket 1 (Ravi Kirana Stores): eggs unit price | ₹7 | ₹7 | yes |
| 331 | CornerNet | run: basket 1 (Ravi Kirana Stores): eggs reason | ₹12 less than at Daily Bake, which asked ₹54. | ₹12 less than at Daily Bake, which asked ₹54. | yes |
| 332 | CornerNet | run: basket 1 (Ravi Kirana Stores): Items | ₹476 | ₹476 | yes |
| 333 | CornerNet | run: basket 1 (Ravi Kirana Stores): Delivery | Free | Free | yes |
| 334 | CornerNet | run: basket 1 (Ravi Kirana Stores): Packing | (not shown) | (not shown) | yes |
| 335 | CornerNet | run: basket 1 (Ravi Kirana Stores): Slot | 2–4 pm | 2–4 pm | yes |
| 336 | CornerNet | run: basket 1 (Ravi Kirana Stores): Total | ₹476 | ₹476 | yes |
| 337 | CornerNet | run: basket 1 (Ravi Kirana Stores): lines + delivery + packing add up to the total | ₹476 | ₹476 | yes |
| 338 | CornerNet | run: basket 1 (Ravi Kirana Stores): hand-off link | https://ravi-kirana.pages.dev/#cart=toor-dal:1kg,rice:5kg,eggs:x6 | https://ravi-kirana.pages.dev/#cart=toor-dal:1kg,rice:5kg,eggs:x6 | yes |
| 339 | CornerNet | run: basket 2 (Green Leaf Vegetables): shop | GGreen Leaf Vegetables | GGreen Leaf Vegetables | yes |
| 340 | CornerNet | run: basket 2 (Green Leaf Vegetables): number of lines | 4 | 4 | yes |
| 341 | CornerNet | run: basket 2 (Green Leaf Vegetables): onion amount | ₹64 | ₹64 | yes |
| 342 | CornerNet | run: basket 2 (Green Leaf Vegetables): onion unit price | ₹32 | ₹32 | yes |
| 343 | CornerNet | run: basket 2 (Green Leaf Vegetables): onion reason | ₹32 less than at Ravi's, which asked ₹96. | ₹32 less than at Ravi's, which asked ₹96. | yes |
| 344 | CornerNet | run: basket 2 (Green Leaf Vegetables): tomato amount | ₹34 | ₹34 | yes |
| 345 | CornerNet | run: basket 2 (Green Leaf Vegetables): tomato unit price | ₹34 | ₹34 | yes |
| 346 | CornerNet | run: basket 2 (Green Leaf Vegetables): tomato reason | Only Green Leaf quoted this. | Only Green Leaf quoted this. | yes |
| 347 | CornerNet | run: basket 2 (Green Leaf Vegetables): potato amount | ₹30 | ₹30 | yes |
| 348 | CornerNet | run: basket 2 (Green Leaf Vegetables): potato unit price | ₹30 | ₹30 | yes |
| 349 | CornerNet | run: basket 2 (Green Leaf Vegetables): potato reason | ₹14 less than at Ravi's, which asked ₹44. | ₹14 less than at Ravi's, which asked ₹44. | yes |
| 350 | CornerNet | run: basket 2 (Green Leaf Vegetables): mint (for coriander) amount | ₹12 | ₹12 | yes |
| 351 | CornerNet | run: basket 2 (Green Leaf Vegetables): mint unit price | ₹12 | ₹12 | yes |
| 352 | CornerNet | run: basket 2 (Green Leaf Vegetables): Items | ₹140 | ₹140 | yes |
| 353 | CornerNet | run: basket 2 (Green Leaf Vegetables): Delivery | Free | Free | yes |
| 354 | CornerNet | run: basket 2 (Green Leaf Vegetables): Packing | (not shown) | (not shown) | yes |
| 355 | CornerNet | run: basket 2 (Green Leaf Vegetables): Slot | 5–7 pm | 5–7 pm | yes |
| 356 | CornerNet | run: basket 2 (Green Leaf Vegetables): Total | ₹140 | ₹140 | yes |
| 357 | CornerNet | run: basket 2 (Green Leaf Vegetables): lines + delivery + packing add up to the total | ₹140 | ₹140 | yes |
| 358 | CornerNet | run: basket 2 (Green Leaf Vegetables): hand-off link | https://green-leaf-veg.pages.dev/#cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 | https://green-leaf-veg.pages.dev/#cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 | yes |
| 359 | CornerNet | run: basket 3 (Daily Bake & Dairy): shop | DDaily Bake & Dairy | DDaily Bake & Dairy | yes |
| 360 | CornerNet | run: basket 3 (Daily Bake & Dairy): number of lines | 2 | 2 | yes |
| 361 | CornerNet | run: basket 3 (Daily Bake & Dairy): milk amount | ₹64 | ₹64 | yes |
| 362 | CornerNet | run: basket 3 (Daily Bake & Dairy): milk unit price | ₹64 | ₹64 | yes |
| 363 | CornerNet | run: basket 3 (Daily Bake & Dairy): milk reason | Only Daily Bake quoted this. | Only Daily Bake quoted this. | yes |
| 364 | CornerNet | run: basket 3 (Daily Bake & Dairy): bread amount | ₹48 | ₹48 | yes |
| 365 | CornerNet | run: basket 3 (Daily Bake & Dairy): bread unit price | ₹48 | ₹48 | yes |
| 366 | CornerNet | run: basket 3 (Daily Bake & Dairy): bread reason | Only Daily Bake quoted this. | Only Daily Bake quoted this. | yes |
| 367 | CornerNet | run: basket 3 (Daily Bake & Dairy): Items | ₹112 | ₹112 | yes |
| 368 | CornerNet | run: basket 3 (Daily Bake & Dairy): Delivery | ₹15 | ₹15 | yes |
| 369 | CornerNet | run: basket 3 (Daily Bake & Dairy): Packing | ₹5 | ₹5 | yes |
| 370 | CornerNet | run: basket 3 (Daily Bake & Dairy): Slot | 2:30–3 pm | 2:30–3 pm | yes |
| 371 | CornerNet | run: basket 3 (Daily Bake & Dairy): Total | ₹132 | ₹132 | yes |
| 372 | CornerNet | run: basket 3 (Daily Bake & Dairy): lines + delivery + packing add up to the total | ₹132 | ₹132 | yes |
| 373 | CornerNet | run: basket 3 (Daily Bake & Dairy): hand-off link | https://daily-bake-dairy.pages.dev/#cart=milk:1L,bread:x1 | https://daily-bake-dairy.pages.dev/#cart=milk:1L,bread:x1 | yes |
| 374 | CornerNet | run: the three basket totals add up to the best split | ₹476 + ₹140 + ₹132 | ₹748 | yes |
| 375 | CornerNet | run: One shop instead, summary | One shop instead · from ₹616, 5 of 9 items | One shop instead · from ₹616, 5 of 9 items | yes |
| 376 | CornerNet | run: One shop instead, row 1 (Ravi Kirana Stores) | ₹616 | ₹616 | yes |
| 377 | CornerNet | run: One shop instead, row 1 cover count | 5 of 9 items / 4 missing | 5 of 9 items / 4 missing | yes |
| 378 | CornerNet | run: One shop instead, row 2 (Green Leaf Vegetables) | ₹128 | ₹128 | yes |
| 379 | CornerNet | run: One shop instead, row 2 cover count | 3 of 9 items / 6 missing | 3 of 9 items / 6 missing | yes |
| 380 | CornerNet | run: One shop instead, row 3 (Daily Bake & Dairy) | ₹186 | ₹186 | yes |
| 381 | CornerNet | run: One shop instead, row 3 cover count | 3 of 9 items / 6 missing | 3 of 9 items / 6 missing | yes |
| 382 | CornerNet | run: the assistant's written answer, every figure in order | ₹748 ₹66 ₹802 ₹736 ₹139 ₹295 ₹42 ₹476 ₹64 ₹34 ₹30 ₹12 ₹140 ₹64 ₹48 ₹15 ₹132 ₹45 ₹616 ₹12 | ₹748 ₹66 ₹802 ₹736 ₹139 ₹295 ₹42 ₹476 ₹64 ₹34 ₹30 ₹12 ₹140 ₹64 ₹48 ₹15 ₹132 ₹45 ₹616 ₹12 | yes |
| 383 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): number of lines | 3 | 3 | yes |
| 384 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 1 name and pack | Toor dal · 1 kg × 1 · ₹139/kg | Toor dal · 1 kg × 1 · ₹139/kg | yes |
| 385 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 1 amount (Toor dal) | ₹139 | ₹139 | yes |
| 386 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 2 name and pack | Sona masoori rice · 5 kg × 1 · ₹59/kg | Sona masoori rice · 5 kg × 1 · ₹59/kg | yes |
| 387 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 2 amount (Sona masoori rice) | ₹295 | ₹295 | yes |
| 388 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 3 name and pack | Eggs · 6 eggs × 1 · ₹7 each | Eggs · 6 eggs × 1 · ₹7 each | yes |
| 389 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): line 3 amount (Eggs) | ₹42 | ₹42 | yes |
| 390 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): Items | ₹476 | ₹476 | yes |
| 391 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): You save vs MRP | ₹25 | ₹25 | yes |
| 392 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): Delivery | Free | Free | yes |
| 393 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): Total | ₹476 | ₹476 | yes |
| 394 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): free-delivery line | Free delivery unlocked | Free delivery unlocked | yes |
| 395 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): cart button in the header | ₹476 | ₹476 | yes |
| 396 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link): CornerNet's slot is one the shop offers | 2–4 pm, 4–6 pm, 6–8 pm | includes 2–4 pm | yes |
| 397 | Ravi Kirana Stores | cart total from the hand-off link vs CornerNet's basket total | ₹476 | ₹476 | yes |
| 398 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): number of lines | 4 | 4 | yes |
| 399 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 1 name and pack | Onion · 1 kg × 2 · ₹32/kg | Onion · 1 kg × 2 · ₹32/kg | yes |
| 400 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 1 amount (Onion) | ₹64 | ₹64 | yes |
| 401 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 2 name and pack | Tomato (hybrid) · 1 kg × 1 · ₹34/kg | Tomato (hybrid) · 1 kg × 1 · ₹34/kg | yes |
| 402 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 2 amount (Tomato (hybrid)) | ₹34 | ₹34 | yes |
| 403 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 3 name and pack | Potato · 1 kg × 1 · ₹30/kg | Potato · 1 kg × 1 · ₹30/kg | yes |
| 404 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 3 amount (Potato) | ₹30 | ₹30 | yes |
| 405 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 4 name and pack | Mint · 1 bunch × 1 · ₹12 each | Mint · 1 bunch × 1 · ₹12 each | yes |
| 406 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): line 4 amount (Mint) | ₹12 | ₹12 | yes |
| 407 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): Items | ₹140 | ₹140 | yes |
| 408 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): You save vs MRP | (not shown) | (not shown) | yes |
| 409 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): Delivery | Free | Free | yes |
| 410 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): Total | ₹140 | ₹140 | yes |
| 411 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): free-delivery line | Free delivery unlocked | Free delivery unlocked | yes |
| 412 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): cart button in the header | ₹140 | ₹140 | yes |
| 413 | Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link): CornerNet's slot is one the shop offers | 7–9 am (tomorrow), 5–7 pm | includes 5–7 pm | yes |
| 414 | Green Leaf Vegetables | cart total from the hand-off link vs CornerNet's basket total | ₹140 | ₹140 | yes |
| 415 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): number of lines | 2 | 2 | yes |
| 416 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): line 1 name and pack | Toned milk · 1 L × 1 · ₹64/L | Toned milk · 1 L × 1 · ₹64/L | yes |
| 417 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): line 1 amount (Toned milk) | ₹64 | ₹64 | yes |
| 418 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): line 2 name and pack | White sandwich bread · 1 loaf × 1 · ₹48 each | White sandwich bread · 1 loaf × 1 · ₹48 each | yes |
| 419 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): line 2 amount (White sandwich bread) | ₹48 | ₹48 | yes |
| 420 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): Items | ₹112 | ₹112 | yes |
| 421 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): You save vs MRP | (not shown) | (not shown) | yes |
| 422 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): Delivery | ₹15 | ₹15 | yes |
| 423 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): Packing | ₹5 | ₹5 | yes |
| 424 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): Total | ₹132 | ₹132 | yes |
| 425 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): cart button in the header | ₹132 | ₹132 | yes |
| 426 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link): CornerNet's slot is one the shop offers | 2:30 pm–3 pm, 3 pm–3:30 pm, 3:30 pm–4 pm, 4 pm–4:30 pm, 4:30 pm–5 pm, 5 pm–5:30 pm | includes 2:30 pm–3 pm | yes |
| 427 | Daily Bake & Dairy | cart total from the hand-off link vs CornerNet's basket total | ₹132 | ₹132 | yes |
| 428 | all three shops | the three carts add up to CornerNet's best split | ₹476 + ₹140 + ₹132 | ₹748 | yes |
| 429 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): number of lines | 5 | 5 | yes |
| 430 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 1 name and pack | Toor dal · 1 kg × 1 · ₹139/kg | Toor dal · 1 kg × 1 · ₹139/kg | yes |
| 431 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 1 amount (Toor dal) | ₹139 | ₹139 | yes |
| 432 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 2 name and pack | Sona masoori rice · 5 kg × 1 · ₹59/kg | Sona masoori rice · 5 kg × 1 · ₹59/kg | yes |
| 433 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 2 amount (Sona masoori rice) | ₹295 | ₹295 | yes |
| 434 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 3 name and pack | Onion · 1 kg × 2 · ₹48/kg | Onion · 1 kg × 2 · ₹48/kg | yes |
| 435 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 3 amount (Onion) | ₹96 | ₹96 | yes |
| 436 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 4 name and pack | Potato · 1 kg × 1 · ₹44/kg | Potato · 1 kg × 1 · ₹44/kg | yes |
| 437 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 4 amount (Potato) | ₹44 | ₹44 | yes |
| 438 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 5 name and pack | Eggs · 6 eggs × 1 · ₹7 each | Eggs · 6 eggs × 1 · ₹7 each | yes |
| 439 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): line 5 amount (Eggs) | ₹42 | ₹42 | yes |
| 440 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): Items | ₹616 | ₹616 | yes |
| 441 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): You save vs MRP | ₹25 | ₹25 | yes |
| 442 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): Delivery | Free | Free | yes |
| 443 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): Total | ₹616 | ₹616 | yes |
| 444 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): free-delivery line | Free delivery unlocked | Free delivery unlocked | yes |
| 445 | Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way): cart button in the header | ₹616 | ₹616 | yes |
| 446 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): number of lines | 2 | 2 | yes |
| 447 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): line 1 name and pack | Toned milk · 1 L × 1 · ₹64/L | Toned milk · 1 L × 1 · ₹64/L | yes |
| 448 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): line 1 amount (Toned milk) | ₹64 | ₹64 | yes |
| 449 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): line 2 name and pack | White sandwich bread · 1 loaf × 1 · ₹48 each | White sandwich bread · 1 loaf × 1 · ₹48 each | yes |
| 450 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): line 2 amount (White sandwich bread) | ₹48 | ₹48 | yes |
| 451 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): Items | ₹112 | ₹112 | yes |
| 452 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): You save vs MRP | (not shown) | (not shown) | yes |
| 453 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): Delivery | ₹15 | ₹15 | yes |
| 454 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): Packing | ₹5 | ₹5 | yes |
| 455 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): Total | ₹132 | ₹132 | yes |
| 456 | Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way): cart button in the header | ₹132 | ₹132 | yes |
| 457 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): number of lines | 1 | 1 | yes |
| 458 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): line 1 name and pack | Tomato (hybrid) · 1 kg × 1 · ₹34/kg | Tomato (hybrid) · 1 kg × 1 · ₹34/kg | yes |
| 459 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): line 1 amount (Tomato (hybrid)) | ₹34 | ₹34 | yes |
| 460 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): Items | ₹34 | ₹34 | yes |
| 461 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): You save vs MRP | (not shown) | (not shown) | yes |
| 462 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): Delivery | ₹20 | ₹20 | yes |
| 463 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): Total | ₹54 | ₹54 | yes |
| 464 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): free-delivery gap | ₹65 | ₹65 | yes |
| 465 | Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way): cart button in the header | ₹54 | ₹54 | yes |
| 466 | all three shops | the one-kirana-first carts add up to CornerNet's ₹802 | ₹802 | ₹802 | yes |
| 467 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): number of lines | 1 | 1 | yes |
| 468 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): line 1 name and pack | Eggs · 6 eggs × 1 · ₹7 each | Eggs · 6 eggs × 1 · ₹7 each | yes |
| 469 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): line 1 amount (Eggs) | ₹42 | ₹42 | yes |
| 470 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): Items | ₹42 | ₹42 | yes |
| 471 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): You save vs MRP | (not shown) | (not shown) | yes |
| 472 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): Delivery | ₹25 | ₹25 | yes |
| 473 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): Total | ₹67 | ₹67 | yes |
| 474 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): free-delivery gap | ₹357 | ₹357 | yes |
| 475 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): minimum-order shortfall | ₹158 | ₹158 | yes |
| 476 | Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum): cart button in the header | ₹67 | ₹67 | yes |
| 477 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): number of lines | 1 | 1 | yes |
| 478 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): line 1 name and pack | Farm eggs · 6 eggs × 1 · ₹9 each | Farm eggs · 6 eggs × 1 · ₹9 each | yes |
| 479 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): line 1 amount (Farm eggs) | ₹54 | ₹54 | yes |
| 480 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): Items | ₹54 | ₹54 | yes |
| 481 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): You save vs MRP | (not shown) | (not shown) | yes |
| 482 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): Delivery | ₹15 | ₹15 | yes |
| 483 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): Packing | ₹5 | ₹5 | yes |
| 484 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): Total | ₹74 | ₹74 | yes |
| 485 | Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order): cart button in the header | ₹74 | ₹74 | yes |
| 486 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): number of lines | 3 | 3 | yes |
| 487 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 1 name and pack | Sona masoori rice · 5 kg × 1 · ₹59/kg | Sona masoori rice · 5 kg × 1 · ₹59/kg | yes |
| 488 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 1 amount (Sona masoori rice) | ₹295 | ₹295 | yes |
| 489 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 2 name and pack | Moong dal · 500 g × 1 · ₹144/kg | Moong dal · 500 g × 1 · ₹144/kg | yes |
| 490 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 2 amount (Moong dal) | ₹72 | ₹72 | yes |
| 491 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 3 name and pack | Thick poha · 500 g × 1 · ₹64/kg | Thick poha · 500 g × 1 · ₹64/kg | yes |
| 492 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): line 3 amount (Thick poha) | ₹32 | ₹32 | yes |
| 493 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): Items | ₹399 | ₹399 | yes |
| 494 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): You save vs MRP | ₹25 | ₹25 | yes |
| 495 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): Delivery | Free | Free | yes |
| 496 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): Total | ₹399 | ₹399 | yes |
| 497 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): free-delivery line | Free delivery unlocked | Free delivery unlocked | yes |
| 498 | Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399): cart button in the header | ₹399 | ₹399 | yes |
| 499 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): number of lines | 2 | 2 | yes |
| 500 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): line 1 name and pack | Onion · 1 kg × 2 · ₹32/kg | Onion · 1 kg × 2 · ₹32/kg | yes |
| 501 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): line 1 amount (Onion) | ₹64 | ₹64 | yes |
| 502 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): line 2 name and pack | French beans · 500 g × 1 · ₹70/kg | French beans · 500 g × 1 · ₹70/kg | yes |
| 503 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): line 2 amount (French beans) | ₹35 | ₹35 | yes |
| 504 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): Items | ₹99 | ₹99 | yes |
| 505 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): You save vs MRP | (not shown) | (not shown) | yes |
| 506 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): Delivery | Free | Free | yes |
| 507 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): Total | ₹99 | ₹99 | yes |
| 508 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): free-delivery line | Free delivery unlocked | Free delivery unlocked | yes |
| 509 | Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99): cart button in the header | ₹99 | ₹99 | yes |
| 510 | Ravi Kirana Stores | wording "free over ₹399" against a cart of exactly ₹399 | Delivery Free | Delivery ₹25 if "over" is meant strictly | **NO** |
| 511 | Green Leaf Vegetables | wording "free over ₹99" against a cart of exactly ₹99 | Delivery Free | Delivery ₹20 if "over" is meant strictly | **NO** |
| 512 | CornerNet | example list: the written answer's figures for Daily Bake add up to the total it states | ₹64 + ₹48 + ₹15 = ₹127 | ₹132 | **NO** |
| 513 | CornerNet vs Ravi Kirana Stores | list below Ravi's minimum order (toor dal 1kg, milk 1L): Ravi Kirana Stores: basket Total on CornerNet vs Total in the shop's cart from the hand-off link | CornerNet ₹225 (Items ₹139, Top-up to minimum order ₹61, Delivery ₹25, Slot 2–4 pm, Total ₹225) | shop cart ₹164 (Items ₹139, Delivery ₹25, Total ₹164) | **NO** |
| 514 | CornerNet vs Ravi Kirana Stores | list below Ravi's minimum order (toor dal 1kg, milk 1L): Ravi Kirana Stores: Toor dal 1 kg, amount on CornerNet vs in the shop's cart | ₹139 | ₹139 | yes |
| 515 | CornerNet vs Ravi Kirana Stores | list below Ravi's minimum order (toor dal 1kg, milk 1L): Ravi Kirana Stores: Toor dal 1 kg, unit price on CornerNet vs in the shop's cart | ₹139/kg | ₹139/kg | yes |
| 516 | CornerNet | list below Ravi's minimum order (toor dal 1kg, milk 1L): Ravi Kirana Stores: lines plus the fee rows on the card add up to the card's Total | ₹225 | ₹225 | yes |
| 517 | CornerNet | list below Ravi's minimum order (toor dal 1kg, milk 1L): Ravi Kirana Stores: the written answer's figures for this shop add up to the total it states | ₹139 + ₹25 = ₹164 | ₹225 | **NO** |
| 518 | CornerNet vs Daily Bake & Dairy | list below Ravi's minimum order (toor dal 1kg, milk 1L): Daily Bake & Dairy: basket Total on CornerNet vs Total in the shop's cart from the hand-off link | CornerNet ₹84 (Items ₹64, Delivery ₹15, Packing ₹5, Slot 2:30 pm–3 pm, Total ₹84) | shop cart ₹84 (Items ₹64, Delivery ₹15, Packing ₹5, Total ₹84) | yes |
| 519 | CornerNet vs Daily Bake & Dairy | list below Ravi's minimum order (toor dal 1kg, milk 1L): Daily Bake & Dairy: Milk 1 L, amount on CornerNet vs in the shop's cart | ₹64 | ₹64 | yes |
| 520 | CornerNet vs Daily Bake & Dairy | list below Ravi's minimum order (toor dal 1kg, milk 1L): Daily Bake & Dairy: Milk 1 L, unit price on CornerNet vs in the shop's cart | ₹64/L | ₹64/L | yes |
| 521 | CornerNet | list below Ravi's minimum order (toor dal 1kg, milk 1L): Daily Bake & Dairy: lines plus the fee rows on the card add up to the card's Total | ₹84 | ₹84 | yes |
| 522 | CornerNet | list below Ravi's minimum order (toor dal 1kg, milk 1L): Daily Bake & Dairy: the written answer's figures for this shop add up to the total it states | ₹64 + ₹15 = ₹79 | ₹84 | **NO** |
| 523 | CornerNet | list below Ravi's minimum order (toor dal 1kg, milk 1L): the basket cards add up to the best-split total | ₹309 | ₹309 | yes |
| 524 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: basket Total on CornerNet vs Total in the shop's cart from the hand-off link | CornerNet ₹415 (Items ₹415, Delivery Free, Slot 2–4 pm, Total ₹415) | shop cart ₹415 (Items ₹415, You save vs MRP ₹25, Delivery Free, Total ₹415) | yes |
| 525 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Rice 1 kg, amount on CornerNet vs in the shop's cart | ₹295 | ₹295 | yes |
| 526 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Rice 1 kg, unit price on CornerNet vs in the shop's cart | ₹295/kg | ₹59/kg | **NO** |
| 527 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Toor dal 250 g, amount on CornerNet vs in the shop's cart | ₹78 | ₹78 | yes |
| 528 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Toor dal 250 g, unit price on CornerNet vs in the shop's cart | ₹312/kg | ₹156/kg | **NO** |
| 529 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Eggs 2 eggs, amount on CornerNet vs in the shop's cart | ₹42 | ₹42 | yes |
| 530 | CornerNet vs Ravi Kirana Stores | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: Eggs 2 eggs, unit price on CornerNet vs in the shop's cart | ₹21 each | ₹7 each | **NO** |
| 531 | CornerNet | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: lines plus the fee rows on the card add up to the card's Total | ₹415 | ₹415 | yes |
| 532 | CornerNet | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Ravi Kirana Stores: the written answer's figures for this shop add up to the total it states | ₹295 + ₹78 + ₹42 = ₹415 | ₹415 | yes |
| 533 | CornerNet vs Daily Bake & Dairy | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Daily Bake & Dairy: basket Total on CornerNet vs Total in the shop's cart from the hand-off link | CornerNet ₹53 (Items ₹33, Delivery ₹15, Packing ₹5, Slot 2:30 pm–3 pm, Total ₹53) | shop cart ₹53 (Items ₹33, Delivery ₹15, Packing ₹5, Total ₹53) | yes |
| 534 | CornerNet vs Daily Bake & Dairy | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Daily Bake & Dairy: Milk 250 ml, amount on CornerNet vs in the shop's cart | ₹33 | ₹33 | yes |
| 535 | CornerNet vs Daily Bake & Dairy | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Daily Bake & Dairy: Milk 250 ml, unit price on CornerNet vs in the shop's cart | ₹132/L | ₹66/L | **NO** |
| 536 | CornerNet | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Daily Bake & Dairy: lines plus the fee rows on the card add up to the card's Total | ₹53 | ₹53 | yes |
| 537 | CornerNet | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): Daily Bake & Dairy: the written answer's figures for this shop add up to the total it states | ₹33 + ₹15 = ₹48 | ₹53 | **NO** |
| 538 | CornerNet | list that asks for less than a pack (rice 1kg, toor dal 250g, 2 eggs, milk 250ml): the basket cards add up to the best-split total | ₹468 | ₹468 | yes |

## Sweep: every ₹ figure in each page state must be a recomputed value

| Site | Page state | ₹ figures found | Not accounted for |
|---|---|---|---|
| Ravi Kirana Stores | staples tab | 48 | none |
| Ravi Kirana Stores | oil tab | 24 | none |
| Ravi Kirana Stores | spices tab | 26 | none |
| Ravi Kirana Stores | beverages tab | 26 | none |
| Ravi Kirana Stores | snacks tab | 17 | none |
| Ravi Kirana Stores | household tab | 21 | none |
| Ravi Kirana Stores | vegetables tab | 17 | none |
| Ravi Kirana Stores | eggs tab | 16 | none |
| Ravi Kirana Stores | raw HTML | 8 | none |
| Green Leaf Vegetables | vegetables tab | 32 | none |
| Green Leaf Vegetables | herbs tab | 17 | none |
| Green Leaf Vegetables | fruit tab | 16 | none |
| Green Leaf Vegetables | raw HTML | 6 | none |
| Daily Bake & Dairy | dairy tab | 32 | none |
| Daily Bake & Dairy | eggs tab | 17 | none |
| Daily Bake & Dairy | bakery tab | 21 | none |
| Daily Bake & Dairy | beverages tab | 16 | none |
| Daily Bake & Dairy | raw HTML | 6 | none |
| CornerNet | static page (text, labels, drawings) | 36 | none |
| CornerNet | raw HTML (head and body) | 34 | none |
| CornerNet | js/story.js (text it can put on the page) | 12 | none |
| CornerNet | js/scenes.js (text it can put on the page) | 2 | none |
| CornerNet | js/hero-story.js (text it can put on the page) | 0 | none |
| CornerNet | page after the run (board, chat, receipt, labels) | 111 | none |
| Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,eggs:x6 (the run's hand-off link) | 60 | none |
| Green Leaf Vegetables | cart from #cart=onion:2kg,tomato:1kg,potato:1kg,mint:x1 (the run's hand-off link) | 43 | none |
| Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the run's hand-off link) | 43 | none |
| Ravi Kirana Stores | cart from #cart=toor-dal:1kg,rice:5kg,onion:2kg,potato:1kg,eggs:x6 (the one-kirana-first way) | 64 | none |
| Daily Bake & Dairy | cart from #cart=milk:1L,bread:x1 (the one-kirana-first way) | 43 | none |
| Green Leaf Vegetables | cart from #cart=tomato:1kg (the one-kirana-first way) | 39 | none |
| Ravi Kirana Stores | cart from #cart=eggs:x6 (below the ₹200 minimum) | 60 | none |
| Daily Bake & Dairy | cart from #cart=eggs:x6 (one small order) | 39 | none |
| Ravi Kirana Stores | cart from #cart=rice:5kg,moong-dal:500g,poha:500g (items come to exactly ₹399) | 58 | none |
| Green Leaf Vegetables | cart from #cart=onion:2kg,beans:500g (items come to exactly ₹99) | 39 | none |

## Console and page errors: 0


## Not checked by the script

- `media/walkthrough.gif` on CornerNet is a picture, so its figures were not read. TODO-VERIFY: look through its frames by eye. (It was recorded from the live no-key run on 23 Dec, after the last price change, so it should carry the same figures.)
- The "Download JSON" receipt file was not opened.
- A run with a real AI key: the written answer is then composed by the model, not the script. TODO-VERIFY with the owner's key. The board, baskets and receipt come from the page's own arithmetic either way.
- Firefox and WebKit: the figures were read in Chromium only. The error-case runs (`qa/judge/01-errors.md`) reached the same ₹748, ₹616 and ₹3,034 totals in all three browsers.
- README, SUBMISSION.md and the Devpost text are outside this check (sites only).

## Defects

Priority follows the brief: P0 wrong numbers, broken flow or privacy; P1 confusing; P2 polish. The directive for this check adds: any two places that disagree count as P0. None of these touch the example list's figures.

| ID | Priority | Browser | Steps to reproduce | What happened | Suggested fix (not applied) |
|---|---|---|---|---|---|
| NUM-1 | P0 (two places disagree) | Chromium (page arithmetic, so all browsers; others TODO-VERIFY) | On CornerNet type `rice 1kg, toor dal 250g, 2 eggs, milk 250ml`, PIN 560034, ask for quotes, allow the shops. Compare each basket line with the shop's cart from "Order at …". | The amounts agree (₹295, ₹78, ₹42, ₹33). The unit prices do not: CornerNet says "Rice 1 kg · ₹295/kg", "Toor dal 250 g · ₹312/kg", "Eggs 2 eggs · ₹21 each", "Milk 250 ml · ₹132/L". The shops say ₹59/kg, ₹156/kg, ₹7 each, ₹66/L. CornerNet divides the pack price by the amount asked for, not by the pack. It also never says the line is a 5 kg bag, a 500 g pack or a tray of 6. | On each basket line show the pack that will be bought and the shop's own unit price, for example "Rice 5 kg pack (you asked 1 kg) · ₹59/kg". Use the pack and count already in the quote (`basket/js/basket-page.js`, the line's unit text). |
| NUM-2 | P0 (two places disagree) | Chromium (others TODO-VERIFY) | Type `toor dal 1kg, milk 1L`, PIN 560034, ask, allow. Read Ravi's basket card, then press "Order at Ravi Kirana Stores". | CornerNet's card: "Items ₹139, Top-up to minimum order ₹61, Delivery ₹25, Total ₹225", and the best split is ₹309. Ravi's cart from the link: "Items ₹139, Delivery ₹25, Total ₹164", with a note to add ₹61 more. So the same basket is ₹225 on one site and ₹164 on the other, and ₹61 of CornerNet's ₹309 is for goods that are not in any cart. | Keep the top-up out of the price: show "₹164 now; Ravi's needs ₹61 more to reach its ₹200 minimum" as a warning on the card, and rank the split on a clearly labelled "₹225 once you add ₹61 of items". Or say the same on Ravi's cart. One wording, both places. |
| NUM-3 | P1 | Chromium (the scripted answer is the same text in all browsers) | Run the example list. Read the assistant's written answer for Daily Bake. | "Daily Bake & Dairy: Milk 1 L ₹64, Bread 1 loaf ₹48; delivery ₹15; … total ₹132". ₹64 + ₹48 + ₹15 is ₹127. The ₹5 packing is on the basket card but not in the sentence. With a list below Ravi's minimum the sentence also leaves out the ₹61 top-up ("₹139; delivery ₹25; total ₹225"). A judge who adds the line up gets a different total. | In `basket/scripted-model.js`, add "packing ₹5" and "top-up ₹61" to each shop's sentence whenever they are not zero. |
| NUM-4 | P2 | Not browser-specific (data) | Read Ravi's shop description in `shops/ravi.config.json` (`data.character`; it is also served in CornerNet's `js/partners.js` and given to assistants). Compare egg prices. | "Stocks onions, potatoes and eggs too, pricier than the market." Onions and potatoes are dearer at Ravi's (₹48 and ₹44 against ₹32 and ₹30). Eggs are not: ₹7 each at Ravi's, ₹9 (₹8.50 by the dozen) at Daily Bake, and the best split buys the eggs at Ravi's because they are cheaper. | Take "and eggs" out of the "pricier" clause, for example "Stocks onions and potatoes too, pricier than the market, and eggs." |
| NUM-5 | P2 | Chromium (shop rules, so all browsers) | Open `https://ravi-kirana.pages.dev/#cart=rice:5kg,moong-dal:500g,poha:500g` (items exactly ₹399) and `https://green-leaf-veg.pages.dev/#cart=onion:2kg,beans:500g` (exactly ₹99). | Delivery is Free at exactly ₹399 and exactly ₹99. The pages, policies and CornerNet's rules all say "free over ₹399" and "free over ₹99". The arithmetic is consistent everywhere (shop and CornerNet both use "at or above"); only the word "over" is off by one rupee. | Say "free from ₹399" and "free from ₹99", or change the rule to strictly over. Wording is the smaller change. |

Not defects, but worth knowing:

- With Green Leaf declined, the best basket is also ₹748 (Ravi ₹616 + Daily Bake ₹132, 7 of 9 items). It is correct; it only happens to be the same figure as the full 9-item split.
- "Fees you avoided ₹45" counts the delivery fee at every shop in the split where free delivery was reached (Ravi ₹25 + Green Leaf ₹20). It is not part of the ₹66; the page does not add the two together anywhere.
