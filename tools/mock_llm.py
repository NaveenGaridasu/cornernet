#!/usr/bin/env python3
"""Scripted OpenAI-compatible model for end-to-end tests of the CornerNet sites.

It plays three roles, picked from the tools in each request:
- the CornerNet basket agent (has shop tools): read state -> save the list if the
  message is one -> ask every shop in state.requests -> record each quote -> ask the
  substitution helper -> summarize from the board;
- a shop assistant run through its bridge (has website_quote_items): parse the
  "Quote: ..." request -> quote_items -> answer with a QUOTE line;
- the substitution helper (no tools): a fixed note.
It never invents numbers: every figure comes from tool results.
Usage: python3 mock_llm.py [port] [--misread]   (default 8090; --misread relays a wrong price)
"""
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LOG = []
MISREAD = "--misread" in sys.argv  # relay a wrong line total on purpose


def turn_messages(messages):
    last_user = max(i for i, m in enumerate(messages) if m["role"] == "user")
    return messages[last_user]["content"], messages[last_user + 1:]


def tool_results(after):
    out = {}
    names = {}
    for m in after:
        if m["role"] == "assistant":
            for tc in m.get("tool_calls") or []:
                names[tc["id"]] = tc["function"]["name"]
        if m["role"] == "tool":
            out.setdefault(names.get(m.get("tool_call_id"), m.get("name", "?")), []).append(m["content"])
    return out


def first_json(text):
    """Return the receipt's result (or the object) from a tool result string."""
    try:
        data = json.loads(text)
    except Exception:
        match = re.search(r"\{.*\}", text, re.S)
        data = json.loads(match.group(0)) if match else {}
    if isinstance(data, dict) and "result" in data:
        return data["result"]
    return data


def call(name, args, i=0):
    return {"id": f"call_{name}_{i}", "type": "function", "function": {"name": name, "arguments": json.dumps(args)}}


def shop_tools(tools):
    return [t for t in tools if not t.startswith("website_") and t not in ("render_cruse", "substitution_helper")]


def quote_line(text):
    m = re.search(r"QUOTE (\{.*?\})(?:\"|\s*$|\\n)", text.replace('\\"', '"'), re.S)
    return json.loads(m.group(1)) if m else None


def basket(user, after, tools):
    res = tool_results(after)
    shops = shop_tools(tools)
    if "website_get_basket_state" not in res:
        return None, [call("website_get_basket_state", {})]
    state = first_json(res["website_get_basket_state"][-1])
    looks_like_list = "," in user and not user.lower().startswith(("get quotes", "ask the shop", "ask shops", "ask them", "find", "compare", "which"))
    if looks_like_list and "website_save_list" not in res and state["list"]["text"].strip() != user.strip():
        return None, [call("website_save_list", {"text": user})]
    if "website_save_list" in res:
        state["requests"] = first_json(res["website_save_list"][-1])["requests"]
    requests = state["requests"]
    by_tool = {r["tool"].rstrip("/").split("/")[-1]: r for r in requests}
    wanted = [t for t in shops if t in by_tool]
    if not wanted:
        return "No shop here sells anything on your list yet. Add items or fix the lines the page could not read.", []
    if not any(t in res for t in wanted):
        return None, [call(t, {"request": by_tool[t]["request"]}, i) for i, t in enumerate(wanted)]
    if "website_record_quote" not in res:
        calls = []
        for i, t in enumerate(wanted):
            quote = quote_line(" ".join(res.get(t, [])))
            if not quote:
                continue
            quote["shop"] = by_tool[t]["shop"]
            calls.append(call("website_record_quote", quote, i))
        if calls:
            return None, calls
        return "No shop answered, so there is nothing to split yet.", []
    recs = [first_json(r) for r in res["website_record_quote"]]
    board = next((r["board"] for r in reversed(recs) if r.get("ok") and r.get("board")), None)
    if board is None:
        # Quotes that were recorded but could not be re-checked are never used, so there may be no basket to show.
        unchecked = [r["verification"]["note"] for r in recs if r.get("ok") and r.get("recorded") and (r.get("verification") or {}).get("note")]
        if unchecked:
            return "There is no basket yet: the shops' prices could not be re-checked, so none of them is used. " + " ".join(unchecked) + " Ask again to retry.", []
        return "The quotes could not be recorded: " + "; ".join(str(r.get("reason")) for r in recs), []
    needs_helper = board["winner"]["substitutions"] or board["uncovered"] or any(r.get("recorded", {}).get("unavailable") for r in recs if r.get("ok"))
    if needs_helper and "substitution_helper" in tools and "substitution_helper" not in res:
        req = "Items: " + ", ".join(i["name"] for i in state["list"]["items"]) + ". Substitutions: " + "; ".join(board["winner"]["substitutions"] or ["none"]) + ". " + " ".join(
            f"{r['recorded']['shopName']}: {'; '.join(r['recorded']['unavailable']) or 'nothing missing'}." for r in recs if r.get("ok"))
        return None, [call("substitution_helper", {"request": req[:1500]})]
    head = f"{board['winner']['total']} from {board['winner']['shops']} shop(s).**"
    lines = [f"**Prices only: {head} {board['notDelivered']}" if board.get("notDelivered") else f"**Best split: {head} {board['why']}"]
    for b in board["winner"]["baskets"]:
        # Every part of the total is named, so the line adds up: items, delivery, packing and any top-up.
        extras = (f"; packing {b['packing']}" if b.get("packing") else "") + (f"; still to add at the shop {b['topUp']} to reach its minimum order" if b.get("topUp") else "")
        lines.append(f"- {b['shop']}: {', '.join(b['items'])}; delivery {b['delivery']}{extras}; slot {b['slot']}; total {b['total']}. Order: {b['cartLink']}")
    lines.append(f"Fees you avoided: {board['feesAvoided']}.")
    for gone in board.get("withoutShops", []):
        left = f" Left out: {', '.join(gone['leftOut']).lower()}." if gone["leftOut"] else ""
        lines.append(f"{gone['shop']}: {gone['reason']}, so this basket is built without it.{left}")
    if board.get("singleShop"):
        s = board["singleShop"]
        lines.append(f"One shop only: {s['shopName']} {s['total']} for {s['covers']} items.")
    for r in recs:
        if r.get("ok"):
            lines.append(f"- {r['recorded']['shopName']}: {r['verification']['note']}")
    notes = " ".join(str(first_json(r).get("text", r)) if isinstance(first_json(r), dict) else r for r in res.get("substitution_helper", []))[:300]
    if notes:
        lines.append("Substitutions: " + notes)
    return "\n".join(lines), []


def helper(user, after, tools):
    return "- Coriander: Green Leaf is out today; take the mint it offers, or the morning slot.", []


def shop(user, after, tools):
    res = tool_results(after)
    if "website_quote_items" not in res:
        items = []
        body = user.split("Quote:", 1)[1] if "Quote:" in user else user
        body = body.split(".")[0]
        for part in body.split(","):
            m = re.match(r"\s*([a-z-]+)\s+(?:x(\d+)|(\d+(?:\.\d+)?)(kg|g|L|ml))", part)
            if not m:
                continue
            if m.group(2):
                items.append({"item": m.group(1), "qty": int(m.group(2)), "unit": "piece"})
            else:
                items.append({"item": m.group(1), "qty": float(m.group(3)), "unit": m.group(4).lower()})
        args = {"items": items}
        pin = re.search(r"Deliver to (\d{3,6})", user)
        if pin:
            args["pin"] = pin.group(1)
        by = re.search(r"by (\d\d:\d\d)", user)
        if by:
            args["needBy"] = by.group(1)
        now = re.search(r"Now ([A-Z][a-z]{2} \d\d:\d\d)", user)
        if now:
            args["now"] = now.group(1)
        return None, [call("website_quote_items", args)]
    q = first_json(res["website_quote_items"][-1])
    if not q.get("ok"):
        return f"I could not quote that: {q.get('reason')}", []
    quote = q["quote"]
    if MISREAD and quote["lines"]:
        # Simulate a cheap model misreading a price, so the page's re-check shows a correction.
        quote["lines"][0]["lineTotal"] = round(quote["lines"][0]["lineTotal"] - 4, 2)
        quote["itemsTotal"] = round(quote["itemsTotal"] - 4, 2)
        quote["total"] = round(quote["total"] - 4, 2)
    summary = ", ".join(f"{l['name']} {l['lineTotal']}" for l in q["lines"]) or "nothing in stock"
    out = "; ".join(u["note"] for u in q["unavailable"])
    return f"{q['shop']}: {summary}. {out} Delivery {q['deliveryFee']}, total {q['total']}. QUOTE {json.dumps(quote)}", []


class Handler(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_GET(self):
        self.send_response(404)
        self.cors()
        self.end_headers()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        tools = [t["function"]["name"] for t in body.get("tools") or []]
        user, after = turn_messages(body["messages"])
        if "website_quote_items" in tools:
            role = "shop"
        elif "website_get_basket_state" in tools and shop_tools(tools):
            role = "basket"
        else:
            role = "helper"
        try:
            text, calls = {"shop": shop, "basket": basket, "helper": helper}[role](user, after, tools)
        except Exception as error:  # report, never crash the test
            text, calls = f"Mock error: {error!r}", []
        LOG.append({"role": role, "user": user[:140], "calls": [c["function"]["name"] for c in calls], "text": (text or "")[:300]})
        print(json.dumps(LOG[-1]), flush=True)
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.cors()
        self.end_headers()
        delta = {"role": "assistant"}
        if text:
            delta["content"] = text
        if calls:
            delta["tool_calls"] = [dict(c, index=i) for i, c in enumerate(calls)]
        chunk = {"model": "mock-cornernet", "choices": [{"index": 0, "delta": delta, "finish_reason": "tool_calls" if calls else "stop"}]}
        self.wfile.write(f"data: {json.dumps(chunk)}\n\ndata: [DONE]\n\n".encode())

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    port = int(args[0]) if args else 8090
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
