# Phase 2a: the 5-minute judge test (before any change)

Dec 26, 2026. Live site, desktop 1440 px, read from the judge-speed frames in `qa/judge/before/fast-scroll/`
(one screen every 400 ms) and from the page's own words. The scores are my estimate of what each judge would
give today, 1 to 10. They are opinions, not measurements.

## What a judge meets, screen by screen (1440 × 900)

| Screen | From (px) | What is on it | What it says about agents |
| --- | --- | --- | --- |
| 1 | 0 | Hero: "Every shop on your lane. No app in between.", the list → three shops → "You pay ₹748" drawing | Small line "Open agentic web · Lakeview Layout"; two small links "Manifest · Network" under the drawing |
| 2 | 900 | Claims strip, then "The difference": ₹802 vs ₹736, two receipts | Nothing |
| 3 | 1,800 | Rest of the receipts; "The three shops · made up for this demo" | Small grey text on each shop: "has its own agent" |
| 4 | 2,700 | "Many delivery apps take a cut…": four cards | Nothing |
| 5 | 3,600 | "Five steps. You say OK before any shop is asked." | Nothing by name; step 3 is the consent |
| 6 | 4,500 | "Made for the people on the lane", street drawing | "Builders: an open example of site agents working together" |
| 7 | 5,400 | "Try it with your list" | Nothing |
| 8 | 6,300 | Your list, Who sees what | Nothing |
| 9 | 7,200 | Best basket (empty until a run) | Nothing |
| 10 | 8,100 | "The agents: Ask CornerNet", the chat, "Agents working for you" with the four agents | **The agent story starts here** |
| 11 | 9,000 | Data receipt, footer with "For agents" files | Manifest and network links |

At judge speed, on screens 1 to 5 some blocks are still blank when the picture is taken: the "You pay" card in
the hero, the CornerNet receipt, and How-it-works steps 2, 4 and 5 (`00-fast-scroll-before.txt`).

## The five judges

| Judge lens | Where they stop | Technological implementation | Design | Potential impact | Quality of idea |
| --- | --- | --- | --- | --- | --- |
| Multi-agent systems (Cognizant AI Lab) | Screen 2, the receipts: "a tidy price comparison; where are the agents?" | 6: four real agent networks and cross-site delegation exist, but nothing in the first two screens shows them; the "Manifest · Network" links open raw JSON | 7: clean, but a blank receipt at scroll speed looks broken | 6 | 7 |
| Internet of agents (MIT NANDA) | Screen 5, How it works: it explains shopping, not discovery | 6: standard files are published and pass Stage 1, but the page never says how a shop is found, how a new one joins, or what happens at 10,000 shops | 7 | 6 | 7: "a shop is just a website with an agent" is the right idea, unsaid |
| Open web and privacy (Mozilla.ai) | Stays longest. Presses "Try the example list", sees "Who sees what", likely runs it and reaches the consent cards | 7: consent per shop, PIN area only, bring-your-own model and the Data receipt are all real and visible once tried | 7 | 7 | 8 |
| Impact (AI Commons) | Screen 6, "Made for the people on the lane": generic lines, a lot of empty space, no real person or shop | 6 | 7 | 5: honest that the shops are made up, but nothing about real users, low-end phones or who has tried it; languages are mentioned only at the list | 7 |
| Rigour (UT Austin) | Screen 5 if they do not run it; the Data receipt if they do | 7 if they run it (verified quotes, receipt), 5 if not: no test count, no link to the tests, no word on which models were tried | 7 | 6 | 7 |

## Pass bar: "every judge lens finds its proof within the first two screens, or one click away"

| Lens | Proof in the first two screens or one click away? | Result |
| --- | --- | --- |
| Multi-agent | Only two small links to raw JSON. The agents panel is on screen 10. | **Fail** |
| Internet of agents | Manifest and network links exist; discovery, joining and scale are not answered anywhere on the page. | **Fail** |
| Open web and privacy | Claims are on screen 2 ("You say OK first", "No shop sees your full list"). The proof (Who sees what, consent card, receipt) is one click plus one typed line away. Nothing about injection. | **Partial** |
| Impact | "Made up for this demo" is on screen 3. No proof of real use exists yet, and the page does not say "not yet". | **Fail** |
| Rigour | "The page checks each price" is on screen 5. Tests are two clicks away (footer → Source → tests). | **Fail** |

## What this means for the build (for the plan, not done yet)

1. The agent story has to move to the first scroll (the brief's "Under the hood" band): four websites, four
   agent networks, the consent step, and links a judge can click.
2. The blank blocks at scroll speed have to go before anything else is added.
3. Each lens needs one honest line with a link within the first two screens: tests and models tried (rigour),
   how a shop is found and joins (internet of agents), what is not proven yet (impact).
