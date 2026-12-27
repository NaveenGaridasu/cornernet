// Registers CornerNet's page operations with the agent runtime. Only the names in
// agent-manifest.json "actions.agentTools" become model tools, called website_<name>.
// Rules stay in js/basket-rules.js and js/basket-page.js; this file only wraps them.
import { BasketPage } from "./js/basket-page.js";
import { BasketRules } from "./js/basket-rules.js";
import { ITEMS } from "./js/item-vocabulary.js";
import { Answers } from "./js/answers.js";

const ITEM_CODES = ITEMS.map((item) => item.code);

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.saveListAction());
    actions.register(SiteActions.recordQuoteAction());
    actions.register(SiteActions.clearAction());
    actions.register(Answers.action());
  }

  static readStateAction() {
    return {
      name: "get_basket_state",
      description: "Read the visitor's list as the page parsed it (items by code, lines it could not read), the settings, the requests (one per shop that sells something on the list: the exact text to send that shop, and its tool), what each shop gets, what no shop gets and what the visitor's AI provider reads, the shops, the quotes recorded so far with their verification, the board (the winner the page worked out, why, each shop's sub-basket, the other options), and the data receipt. Changes nothing. Call it first in every turn: the visitor can also edit the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => BasketPage.page.getState(),
    };
  }

  static saveListAction() {
    return {
      name: "save_list",
      description: "Call it only when the visitor gives or changes their list, PIN code, need-by time or priority. The page parses the list text itself with the shared item vocabulary. Keeps values not given. Returns the parsed items, lines it could not read, and the new per-shop requests, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          text: { type: "string", maxLength: 2000, description: "The list as the visitor wrote it, one item per line or comma, such as \"2kg onion, 1L milk, toor dal 1kg, 6 eggs, bread\"." },
          pin: { type: "string", maxLength: 6, description: "6-digit PIN code or its first 3 digits; empty to clear. Shops only ever get the first 3 digits." },
          needBy: { type: "string", maxLength: 5, description: "Time the order must arrive by, HH:MM 24-hour; empty to clear." },
          priority: { type: "string", enum: Object.keys(BasketRules.PRIORITY), description: "cheapest, fastest or fewest (shops)." },
        },
      },
      execute: (args) => BasketPage.page.saveListFromAssistant(args),
    };
  }

  static recordQuoteAction() {
    // The rupee amounts carry no range here on purpose: BasketRules.checkQuote() holds the range (0 to 1,00,000)
    // and refuses with a reason, which the page shows on the shop's row and in the data receipt. A range in this
    // schema would refuse the call before the page saw it, and the row could only say "No answer".
    return {
      name: "record_quote",
      description: "Call it once per shop that answered, in the same reply, copying the JSON of the QUOTE line at the end of that shop's answer exactly (no rounding, no items added). The page refuses an item the shop does not sell, re-checks the quote with the shop's own price tool, works out the best split and returns the board.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shop", "lines", "itemsTotal", "total"],
        properties: {
          shop: { type: "string", enum: BasketRules.SHOP_IDS, description: "Shop id from get_basket_state (the \"shop\" field of the QUOTE line)." },
          lines: {
            type: "array", maxItems: 40, description: "The QUOTE line's lines, as they are.",
            items: {
              type: "object", additionalProperties: false, required: ["item", "lineTotal"],
              properties: {
                item: { type: "string", enum: ITEM_CODES },
                product: { type: "string", maxLength: 20 },
                count: { type: "integer", minimum: 1, maximum: 100 },
                pack: { type: "string", maxLength: 20 },
                lineTotal: { type: "number", description: "Rupees." },
              },
            },
          },
          unavailable: {
            type: "array", maxItems: 40, description: "The QUOTE line's unavailable entries, as they are.",
            items: {
              type: "object", additionalProperties: false, required: ["item", "status"],
              properties: {
                item: { type: "string", enum: ITEM_CODES },
                status: { type: "string", enum: ["out", "not-stocked"] },
                substitutes: { type: "array", maxItems: 5, items: { type: "object", additionalProperties: false, required: ["item", "lineTotal"], properties: { item: { type: "string", enum: ITEM_CODES }, lineTotal: { type: "number", minimum: 0, maximum: 100000 } } } },
              },
            },
          },
          itemsTotal: { type: "number", description: "Rupees." },
          deliveryFee: { type: "number", minimum: 0, maximum: 10000, description: "Rupees." },
          freeDeliveryOver: { type: "number", description: "Rupees; 0 means no threshold." },
          minimumOrder: { type: "number", description: "Rupees; 0 means no minimum." },
          shortfall: { type: "number", description: "Rupees." },
          packing: { type: "number", minimum: 0, maximum: 10000, description: "Rupees." },
          total: { type: "number", description: "Rupees." },
          slots: { type: "array", maxItems: 12, items: { type: "object", additionalProperties: false, required: ["id", "label", "end"], properties: { id: { type: "string", maxLength: 20 }, label: { type: "string", maxLength: 40 }, end: { type: "string", maxLength: 5 }, day: { type: "string", enum: ["today", "tomorrow"] } } } },
        },
      },
      execute: (args) => BasketPage.page.recordQuote(args),
    };
  }

  static clearAction() {
    return {
      name: "clear_board",
      description: "Call it only when the visitor asks to start over. Removes every quote from the board; the list stays.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => BasketPage.page.clearBoard(),
    };
  }
}

export const registerActions = SiteActions.registerActions;
