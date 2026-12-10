// Re-checks a quote with the shop's own tools. After the visitor allows a shop
// call, the runtime registers that shop's shared bridge reads (quote_items,
// check_delivery) in its action registry; each runs the shop's own code
// on the shop's origin in a hidden frame. This module only finds and calls them. It
// never contacts a shop the visitor has not allowed in this session: with no
// registered reads, it reports the shop as not contacted, and the quote stays unverified.

export class QuoteVerifier {
  static TIMEOUT_MS = 20000;

  /**
   * :param registry: The runtime's action registry (engine.actions).
   */
  constructor(registry) {
    this.registry = registry;
  }

  /**
   * Find a shop's shared read by origin and name.
   *
   * :return: The registry entry, or null when the shop was not contacted.
   */
  entry(origin, name) {
    for (const item of this.registry.entries.values()) {
      if (item.name === name && item.availability === "bridge" && new URL(item.base).origin === origin) {
        return item;
      }
    }
    return null;
  }

  /**
   * Run one of the shop's shared reads.
   *
   * :param origin: The shop's origin.
   * :param name: The read's name, such as "quote_items".
   * :param args: Its arguments.
   * :return: The read's result.
   * :raises Error: "not contacted" when the shop's reads are not registered, or the
   *   bridge's own error.
   */
  async read(origin, name, args) {
    const entry = this.entry(origin, name);
    if (!entry) {
      throw new Error("not contacted");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), QuoteVerifier.TIMEOUT_MS);
    try {
      return await Promise.race([
        entry.execute(structuredClone(args), { requestId: `verify-${Date.now()}`, signal: controller.signal }),
        new Promise((_, reject) => controller.signal.addEventListener("abort", () => reject(new Error("timed out")))),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
}
