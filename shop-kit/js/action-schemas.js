// Input schemas shared by the page's actions (site-actions.js) and the bridge's
// (bridge/bridge-actions.js). No page code here: the bridge frame has no page.
import { ShopRules } from "./shop-rules.js";
import { ITEMS } from "./item-vocabulary.js";

export class ActionSchemas {
  static ITEM_CODES = ITEMS.map((item) => item.code);

  static quoteItems() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["items"],
      properties: {
        items: {
          type: "array",
          minItems: 1,
          maxItems: 40,
          description: "The items to price, by shared item code.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["item", "qty"],
            properties: {
              item: { type: "string", enum: ActionSchemas.ITEM_CODES, description: "Item code from the shared vocabulary, such as toor-dal, onion, milk, eggs." },
              qty: { type: "number", minimum: 0.05, maximum: 1000, description: "Quantity in the unit given." },
              unit: { type: "string", enum: ShopRules.UNITS, description: "kg, g, l, ml or piece. Default: the item's base unit (kg, l or piece)." },
            },
          },
        },
        pin: { type: "string", minLength: 3, maxLength: 6, description: "6-digit PIN code or its first 3 digits, to check delivery and list slots." },
        needBy: { type: "string", minLength: 5, maxLength: 5, description: "Optional time the order must arrive by, HH:MM 24-hour, to mark which slots meet it." },
        now: { type: "string", minLength: 5, maxLength: 9, description: "The clock stamp a request names, such as \"Sat 14:00\" or \"14:00\" (neighbourhood time, Asia/Kolkata). Leave out to use this shop's own clock." },
      },
    };
  }

  static delivery() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["pin"],
      properties: {
        pin: { type: "string", minLength: 3, maxLength: 6, description: "6-digit PIN code or its first 3 digits, digits only. Prefer the first 3 digits unless the visitor gave a full PIN." },
        needBy: { type: "string", minLength: 5, maxLength: 5, description: "Optional time the order must arrive by, HH:MM 24-hour." },
        now: { type: "string", minLength: 5, maxLength: 9, description: "The clock stamp a request names, such as \"Sat 14:00\" or \"14:00\" (neighbourhood time, Asia/Kolkata). Leave out to use this shop's own clock." },
      },
    };
  }

  static setCart() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["changes"],
      properties: {
        changes: {
          type: "array",
          minItems: 1,
          maxItems: 40,
          description: "Products to set in the cart. A count of 0 removes the product.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["product", "count"],
            properties: {
              product: { type: "string", enum: ShopRules.productCodes(), description: "Product code from get_shop_state." },
              count: { type: "integer", minimum: 0, maximum: 20, description: "How many of this pack." },
            },
          },
        },
      },
    };
  }

  static chooseSlot() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["slotId"],
      properties: {
        slotId: { type: "string", minLength: 1, maxLength: 20, description: "Slot id from check_delivery or get_shop_state." },
      },
    };
  }

  static placeOrder() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["name", "phone", "address", "pin", "expectedVersion"],
      properties: {
        name: { type: "string", minLength: 2, maxLength: 80, description: "Name the visitor gave." },
        phone: { type: "string", minLength: 10, maxLength: 14, description: "10-digit Indian mobile number the visitor gave, in this chat or on this page." },
        address: { type: "string", minLength: 6, maxLength: 160, description: "Delivery address the visitor gave: house, street, landmark." },
        pin: { type: "string", minLength: 6, maxLength: 6, description: "6-digit PIN code the visitor gave." },
        expectedVersion: { type: "integer", minimum: 0, description: "The latest version in this turn: from website_get_shop_state, or from a cart or slot change made after that read." },
      },
    };
  }
}
