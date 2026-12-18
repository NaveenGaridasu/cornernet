# Proposal: a shared item vocabulary for agent baskets

**Status:** draft proposal, not posted anywhere yet. **Version:** 0.2. **From:** CornerNet, an entry in
the Open Agentic Web Challenge. **Files:** [item-vocabulary.schema.json](item-vocabulary.schema.json)
(the proposed format) and [item-vocabulary.json](item-vocabulary.json) (our 53-item grocery sample).

## The problem

The open agentic web lets an agent on one site call a tool on another. That works well for one
shop. It breaks down the moment a visitor wants the same thing from several shops and the best
answer overall.

Ask three shops for "2 kg onion" in free text and each one reads it its own way: one prices a 5 kg
sack, one matches "spring onion", one answers per piece. The calling agent then has to guess
whether three replies describe the same thing, and a guess is not something to hand a person
as "the cheapest". Free text also carries more than it should. A whole pasted list tells every
shop what the visitor buys elsewhere.

## The proposal

A **small, public JSON document** that names the things being asked for. Shops map their own
products to it. Agents exchange its codes and nothing else.

Each item has five required fields and one optional one:

| Field | Meaning | Example |
| --- | --- | --- |
| `code` | Stable id, lower case, hyphenated, never reused | `toor-dal` |
| `name` | Plain English name for people | `Toor dal` |
| `category` | What kind of shop stocks it | `staples` |
| `baseUnit` | How it is measured and how unit prices compare: `kg`, `l` or `piece` | `kg` |
| `aliases` | What people type, lower case | `tur dal`, `arhar dal` |
| `spoken` (optional) | What people say, keyed by BCP 47 language, in the language's script and in Latin letters | `te`: `కందిపప్పు`, `kandipappu` |

Three rules make it work:

1. **A request is codes and quantities in base units.** CornerNet sends each shop one short line,
   such as `Quote: toor-dal 1kg, onion 2kg, eggs x6.` A reply prices each code, with the pack
   chosen, the unit price in the base unit, and stock.
2. **The vocabulary holds no prices, brands or stock.** Those belong to each shop. The vocabulary
   only says what the question means.
3. **Codes are forever.** Within a major version a code is never removed and never changes
   meaning. New items and new words are added; a mistake is fixed by adding a code and marking
   the old one as replaced.

## What it buys

- **Comparable answers.** Unit prices from different origins are in the same unit for the same
  thing, so "cheapest" can be computed by plain code and re-checked against each shop.
- **Less data leaving the page.** The visitor's list is read on their own page, by plain code,
  against the vocabulary. Each shop is then sent only the codes it stocks. No shop sees the rest of
  the list, and no model needs to see the list at all.
- **Languages for free.** Words in other languages are data, not code. Adding Telugu, Hindi and
  Kannada words to our sample let the same page read "రెండు కిలోల ఉల్లిపాయలు", "do kilo pyaaz"
  and "2 kg onion" as the same request, with no model and no network call.
- **A small job for a shop.** A shop adds one field, the item code, to each product row it
  already has.

## What we have tried

CornerNet runs this across four origins: one basket site and three demo shops built from one kit
(the shops and their prices are fictional samples). The basket page reads a list with the
vocabulary, asks each shop for the items it sells, re-checks every quote with the shop's own
price tool, and works out the cheapest split, fees included. Our tests cover every item in many
lists: no shop ever receives an item it does not stock.

What we have not shown: more than one domain, more than 53 items, a vocabulary shared by
shops that did not come from our kit, or words checked by native speakers.

## Open questions for the community

1. **Where does a site say which vocabulary it speaks?** One option is an optional field beside a
   network's tools, giving the vocabulary's URL and version. We have not added one, because the
   spec does not define it.
2. **One vocabulary or many?** Grocery in Bengaluru and hardware in Berlin will not share a list.
   A vocabulary per domain and region, each small and versioned, seems more realistic than one
   global list. How would they be found?
3. **Existing catalogues.** Should a code be able to point to an entry in GS1's product
   classification or to a schema.org type, so that large retailers can map across?
4. **Units.** Three base units cover groceries. Lengths, areas and time (for services) would need
   more.
5. **Who looks after it?** Additive changes by pull request, with a named maintainer per
   vocabulary, would be enough to start.

## How to try it

`item-vocabulary.schema.json` is JSON Schema (2020-12). Our sample passes it, and a test in the
CornerNet repository keeps the two in step. To publish a shop that speaks the sample vocabulary,
copy one config file in the CornerNet shop kit and set an item code on each product.

Feedback is welcome on the format, the three rules and the open questions.
