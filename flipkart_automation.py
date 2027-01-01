import os
from dataclasses import dataclass, asdict
from google import genai


@dataclass
class FlipkartOrder:
    order_id: str
    sku: str
    city: str
    pincode: str
    payment_mode: str  # "COD" or "Prepaid"
    amount: float
    buyer_rto_history: int = 0


def score_rto_risk(order: FlipkartOrder) -> dict:
    if order.payment_mode.upper() != "COD":
        return {"order_id": order.order_id, "risk": "Low", "score": 10, "action": "Auto-Approve"}

    score = 25
    if order.amount >= 1200:
        score += 30
    if order.buyer_rto_history > 0:
        score += 35
    if order.pincode.startswith(("395", "302", "452", "226")):  # High-volume Tier-2/3 COD hubs
        score += 10

    risk = "High" if score >= 65 else ("Medium" if score >= 40 else "Low")
    action = (
        f"Send WhatsApp UPI Nudge (₹50 off: upi://pay?pa=bharatflow@okaxis&am={int(order.amount - 50)})"
        if risk in ("High", "Medium")
        else "Auto-Approve"
    )
    return {"order_id": order.order_id, "risk": risk, "score": score, "action": action}


def optimize_flipkart_listing(product_name: str, category: str, features: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return f"[Demo] Flipkart SEO Title: {product_name} | {category} | Best Quality ({features})"
    client = genai.Client(api_key=api_key)
    prompt = (
        f"You are a Flipkart Seller SEO expert. Create an optimized Flipkart product title (max 120 chars), "
        f"3 concise bullet points, and 5 high-intent search keywords for:\n"
        f"Product: {product_name}\nCategory: {category}\nFeatures: {features}"
    )
    resp = client.models.generate_content(model="gemini-3.5-flash-lite", contents=prompt)
    return resp.text


if __name__ == "__main__":
    import csv
    import sys

    if len(sys.argv) > 1:
        csv_path = sys.argv[1]
        print(f"=== Flipkart COD RTO Guard Report ({csv_path}) ===")
        with open(csv_path, newline="", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                norm = {k.strip().lower().replace(" ", "_"): v for k, v in row.items() if k}
                order = FlipkartOrder(
                    order_id=norm.get("order_id") or norm.get("order_item_id") or "UNKNOWN",
                    sku=norm.get("sku") or norm.get("fsn") or "N/A",
                    city=norm.get("city") or norm.get("buyer_city") or "N/A",
                    pincode=norm.get("pincode") or norm.get("pin_code") or "000000",
                    payment_mode=norm.get("payment_mode") or norm.get("payment_type") or "COD",
                    amount=float(norm.get("amount") or norm.get("selling_price") or norm.get("total") or 0),
                    buyer_rto_history=int(norm.get("buyer_rto_history") or 0),
                )
                print(score_rto_risk(order))
    else:
        sample_orders = [
            FlipkartOrder("FK-9011", "KURTI-RED-M", "Surat", "395002", "COD", 1499, buyer_rto_history=1),
            FlipkartOrder("FK-9012", "WATCH-BLK-01", "Jaipur", "302001", "COD", 899, buyer_rto_history=0),
            FlipkartOrder("FK-9013", "SAREE-SLK-09", "Indore", "452001", "Prepaid", 1999, buyer_rto_history=0),
        ]
        print("=== Flipkart COD RTO Guard Report ===")
        for o in sample_orders:
            print(score_rto_risk(o))
