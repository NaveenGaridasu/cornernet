// The reads this shop shares with other agent sites, through its action bridge.
// The bridge frame has no page, so these use the shop's data and rules directly
// (js/shop-rules.js), the same rules the page uses. Each read has the same name and
// input as the page's own action, so the network's instructions fit both.
// All three return only public facts (catalog, prices, fees, slots), so they are shared
// with every site ("*"). Nothing here sees one visitor's cart or order.
import { SHOP } from "../js/shop-data.js";
import { ShopRules } from "../js/shop-rules.js";
import { ActionSchemas } from "../js/action-schemas.js";

class BridgeActions {
  static EVERY_SITE = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.shared({
      name: "get_shop_state",
      description: "Read the catalog (every product with its code, item code, pack, price, MRP, unit price and stock), delivery terms and slots, and page facts. Changes nothing. Call it before answering about products.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    }));
    actions.register(BridgeActions.shared({
      name: "quote_items",
      description: "Price a list of items by shared item code: best pack per quantity, unit prices, stock, substitutes for anything out today, delivery fee, free-delivery gap, minimum-order shortfall, packing, total and slots for a PIN. Returns a quote object ready to copy into a QUOTE line. Use it for every price you report.",
      inputSchema: ActionSchemas.quoteItems(),
      execute: (args) => ShopRules.quoteItems(BridgeActions.areaOnly(args)),
    }));
    actions.register(BridgeActions.shared({
      name: "check_delivery",
      description: "Check whether this shop delivers to a PIN code or its first 3 digits, and list the slots on offer. Changes nothing.",
      inputSchema: ActionSchemas.delivery(),
      execute: (args) => ShopRules.checkDelivery(BridgeActions.areaOnly(args).pin, ShopRules.nowFrom(args.now), args.needBy),
    }));
  }

  /**
   * A read shared with another site works on the PIN area alone. If a caller sends a full
   * PIN code, only its first 3 digits are used: the rest never reaches the shop's rules.
   */
  static areaOnly(args) {
    return args && typeof args.pin === "string" && args.pin.length > 3 ? { ...args, pin: args.pin.slice(0, 3) } : args;
  }

  static shared(definition) {
    return { effect: "read", availability: "bridge", callerOrigins: BridgeActions.EVERY_SITE, ...definition };
  }

  static readState() {
    return {
      shop: SHOP.name,
      items: ShopRules.itemCodes(),
      products: SHOP.products.map(ShopRules.describeProduct),
      slots: ShopRules.slots(),
      pageFacts: ShopRules.facts(BridgeActions.PAGE),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
