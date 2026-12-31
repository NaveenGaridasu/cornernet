// The seven steps of the recorded test run: one list for the player on the page (test-run.js) and for the script that
// takes the pictures (tools/walkthrough.mjs), so the words and the pictures cannot drift apart.
export const RUN_STEPS = [
  { title: "Write one list. See exactly what each shop will be asked.", alt: "The example list, with what each shop will be asked." },
  { title: "Ask the assistant: get quotes for my list.", alt: "The assistant, with \"get quotes for my list\" typed in." },
  { title: "Nothing is sent until you allow each shop.", alt: "The approval card for Rajwada Provisions." },
  { title: "Each shop's own agent answers. The page re-checks every price.", alt: "Three quotes, each checked again with its shop." },
  { title: "The page, not the AI, works out the cheapest split.", alt: "The best split: ₹748 across three shops." },
  { title: "One basket per shop, every fee shown.", alt: "One basket for each of the three shops." },
  { title: "You order on the shop's own site, with the cart filled.", alt: "The Rajwada Provisions page with its cart filled." },
];
export const RUN_NOTE = "Recorded with the project's scripted test model. A real run uses your own AI key and takes longer.";
