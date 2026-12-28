# Draft pull request: add CornerNet to the agentic websites list

**Not posted.** For Naveen to review, fill in the one blank and open by hand.

- **Repository:** `cognizant-ai-labs/agentic-web`
- **File:** `docs/agentic_websites.md`
- **Change:** add the four rows below at the end of the table. The format matches the table's five
  columns as they were on 28 Dec 2026 (URL, Name, Description, DevPost Team, Agent URL). Check the
  last few rows of the file again before opening the pull request, in case the format has moved on.
- **Blank to fill:** `[FILL: Devpost team name]` in each row, exactly as it appears on Devpost.

## Title

Add CornerNet (basket site and three demo shops) to the agentic websites list

## Rows to add

```markdown
|https://cornernet.pages.dev/|CornerNet| Turns one shopping list into the cheapest split across neighbourhood shops. Reads the list on the page with plain code, asks each shop only for the items it sells, one consent card per shop, re-checks every quote with the shop's own price tool and shows a receipt of what each shop was sent. The page stops any request the model tried to widen. Works with no AI key.| [FILL: Devpost team name] | [Link](https://cornernet.pages.dev/cornernet_basket.network.json) |
|https://ravi-kirana.pages.dev/|Rajwada Provisions (CornerNet demo shop)| A fictional kirana with sample prices, built from the CornerNet shop kit. Answers stock and price questions, prices a list by shared item code with delivery fees and slots, and fills a demo cart. Callable by peers: its price tool is read-only.| [FILL: Devpost team name] | [Link](https://ravi-kirana.pages.dev/ravi_kirana.network.json) |
|https://green-leaf-veg.pages.dev/|Green Leaf Vegetables (CornerNet demo shop)| A fictional vegetable shop with sample prices, built from the CornerNet shop kit. Prices a list by shared item code, offers substitutes for what is out today and checks delivery by PIN area. Callable by peers: its price tool is read-only.| [FILL: Devpost team name] | [Link](https://green-leaf-veg.pages.dev/green_leaf_veg.network.json) |
|https://daily-bake-dairy.pages.dev/|Daily Bake & Dairy (CornerNet demo shop)| A fictional bakery and dairy with sample prices, built from the CornerNet shop kit. Prices milk, eggs, bread and more by shared item code, with delivery slots and a demo cart. Callable by peers: its price tool is read-only.| [FILL: Devpost team name] | [Link](https://daily-bake-dairy.pages.dev/daily_bake_dairy.network.json) |
```

## Description

Adds CornerNet, an entry in the Open Agentic Web Challenge, to the list: one basket site and
three demo shops on four separate origins.

- The three shops are fictional and their prices are sample data; each row says so.
- All four sites pass the validator, and each shop passes the partner check from the basket
  site's origin. An hourly check of all four runs in the project's repository.
- Source and the shop kit: https://github.com/NaveenGaridasu/cornernet

Only `docs/agentic_websites.md` changes: four rows added at the end of the table.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
