// Registers the shop page's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Business rules stay in js/shop-rules.js and js/shop-page.js; this file only wraps them.
import { ShopPage } from "./js/shop-page.js";
import { ActionSchemas } from "./js/action-schemas.js";

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.quoteAction());
    actions.register(SiteActions.deliveryAction());
    actions.register(SiteActions.setCartAction());
    actions.register(SiteActions.chooseSlotAction());
    actions.register(SiteActions.placeOrderAction());
  }

  static readStateAction() {
    return {
      name: "get_shop_state",
      description: "Read the catalog (every product with its code, item code, pack, price, MRP, unit price per kg, litre or piece, and stock), the cart with its version, lines and fees, the delivery slots on offer, the chosen slot, the latest order, and page facts (delivery terms, address, support, policies). Changes nothing. Call it before answering about products or the cart, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return ShopPage.page.getState();
  }

  static quoteAction() {
    return {
      name: "quote_items",
      description: "Price a list of items by shared item code without changing the cart: the best pack for each quantity, unit prices, stock, substitutes offered for anything out today, items this shop does not sell, delivery fee and the gap to free delivery, minimum-order shortfall, packing and the total, plus delivery slots when a PIN is given. Returns a quote object ready to copy into a QUOTE line. Use it for every price you report.",
      effect: "read",
      inputSchema: ActionSchemas.quoteItems(),
      execute: SiteActions.quote,
    };
  }

  static quote(args) {
    return ShopPage.page.quoteItems(args);
  }

  static deliveryAction() {
    return {
      name: "check_delivery",
      description: "Check whether this shop delivers to a PIN code (6 digits or its first 3) and list the delivery slots on offer, marking which meet a needBy time. Changes nothing.",
      effect: "read",
      inputSchema: ActionSchemas.delivery(),
      execute: SiteActions.delivery,
    };
  }

  static delivery(args) {
    return ShopPage.page.checkDelivery(args.pin, args.needBy);
  }

  static setCartAction() {
    return {
      name: "set_cart",
      description: "Call it only when the visitor asks to add, change or remove products in the cart on this page. Sets the count of each product given, keeping the rest. Returns the new cart, its fees and version, or ok false with a reason. Does not place an order.",
      effect: "write",
      inputSchema: ActionSchemas.setCart(),
      execute: SiteActions.setCart,
    };
  }

  static setCart(args) {
    return ShopPage.page.setCart(args.changes);
  }

  static chooseSlotAction() {
    return {
      name: "choose_slot",
      description: "Call it only when the visitor picks a delivery slot. Sets the slot on the page from the ids check_delivery or get_shop_state list. Returns the cart's version, or ok false with a reason.",
      effect: "write",
      inputSchema: ActionSchemas.chooseSlot(),
      execute: SiteActions.chooseSlot,
    };
  }

  static chooseSlot(args) {
    return ShopPage.page.chooseSlot(args.slotId);
  }

  static placeOrderAction() {
    return {
      name: "place_order",
      description: "Place the demo order for the cart and slot on this page. First ask for the visitor's name, mobile number, delivery address and 6-digit PIN code; use only what they typed here or on this page. In the turn you call it, first call website_get_shop_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The site refuses a stale expectedVersion, an empty cart, a cart under the minimum order, or a missing slot. Returns the order code and next steps.",
      effect: "irreversible",
      inputSchema: ActionSchemas.placeOrder(),
      execute: SiteActions.placeOrder,
    };
  }

  static placeOrder(args) {
    return ShopPage.page.placeOrder(args);
  }
}

export const registerActions = SiteActions.registerActions;
