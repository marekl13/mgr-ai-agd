import re
import time
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin

BASE = "https://www.mediaexpert.pl"

HEADERS = {
    # UA jak do przeglądarki (mniej podejrzeń niż "botowy" UA)
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                  "AppleWebKit/537.36 (KHTML, like Gecko) "
                  "Chrome/120.0.0.0 Safari/537.36",
    "Accept-Language": "pl-PL,pl;q=0.9,en;q=0.8",
}

LISTING_PREFIX = "/agd/lodowki-i-zamrazarki/lodowki/"


def fetch(url: str) -> str:
    """Pobiera HTML i wypisuje podstawowe info diagnostyczne."""
    r = requests.get(url, headers=HEADERS, timeout=25, allow_redirects=True)
    print(f"[fetch] {r.status_code} {r.url}")
    r.raise_for_status()
    time.sleep(0.6)  # bądź grzeczny :)
    return r.text


def extract_product_urls(listing_html: str) -> list[str]:
    """
    Wyciąga URL-e produktów z listingu.
    Uwaga: nie filtrujemy po słowie 'lodowka' w URL, bo często go nie ma.
    """
    soup = BeautifulSoup(listing_html, "html.parser")
    urls: set[str] = set()

    for a in soup.select("a[href]"):
        href = (a.get("href") or "").strip()

        # Interesują nas tylko linki do lodówek w tej kategorii
        if href.startswith(LISTING_PREFIX):
            clean = href.split("?")[0].split("#")[0]
            urls.add(urljoin(BASE, clean))

    return sorted(urls)


def parse_fridge_features_from_text(text: str) -> dict:
    """
    Wyciąga kluczowe parametry z tekstu strony produktu (proste regexy).
    To jest "best-effort" – zależy od tego, jak ME renderuje treść.
    """
    out: dict[str, str] = {}

    # Wymiary (WxSxG) [cm]: 203 x 59.5 x 67.5
    m = re.search(
        r"Wymiary\s*\(WxSxG\)\s*\[cm\]:\s*([\d.,]+)\s*x\s*([\d.,]+)\s*x\s*([\d.,]+)",
        text,
        flags=re.IGNORECASE,
    )
    if m:
        out["height_cm"] = m.group(1).replace(",", ".")
        out["width_cm"] = m.group(2).replace(",", ".")
        out["depth_cm"] = m.group(3).replace(",", ".")

    # Poziom hałasu [dB]: 35
    m = re.search(r"Poziom hałasu\s*\[dB\]:\s*([\d.,]+)", text, flags=re.IGNORECASE)
    if m:
        out["noise_db"] = m.group(1).replace(",", ".")

    # Roczne zużycie prądu: 174 kWh
    m = re.search(r"Roczne zużycie prądu:\s*([\d.,]+)\s*kWh", text, flags=re.IGNORECASE)
    if m:
        out["energy_kwh_year"] = m.group(1).replace(",", ".")

    # Bezszronowa (No Frost): Pełny No Frost
    m = re.search(r"Bezszronowa\s*\(No Frost\):\s*([^\n\r]+)", text, flags=re.IGNORECASE)
    if m:
        out["nofrost_text"] = m.group(1).strip()

    # Pojemność [l]: 277 chłodziarka + 110 zamrażarka
    m = re.search(
        r"Pojemność\s*\[l\]:\s*([\d.,]+)\s*chłodziarka\s*\+\s*([\d.,]+)\s*zamrażarka",
        text,
        flags=re.IGNORECASE,
    )
    if m:
        out["capacity_fridge_l"] = m.group(1).replace(",", ".")
        out["capacity_freezer_l"] = m.group(2).replace(",", ".")

    return out


def scrape_fridges(start_url: str, pages: int = 1, limit_per_page: int = 10) -> list[dict]:
    all_products: list[dict] = []

    for page in range(1, pages + 1):
        url = start_url if page == 1 else f"{start_url}?page={page}"
        print(f"\n[listing] page={page} url={url}")

        html = fetch(url)
        product_urls = extract_product_urls(html)
        print(f"[listing] found urls: {len(product_urls)}")

        # limit, żeby testowo nie pobierać 200 stron
        product_urls = product_urls[:limit_per_page]

        for i, purl in enumerate(product_urls, start=1):
            print(f"  [product {i}/{len(product_urls)}] {purl}")
            ph = fetch(purl)

            soup = BeautifulSoup(ph, "html.parser")
            text = soup.get_text("\n", strip=True)

            title = soup.title.get_text(strip=True) if soup.title else purl
            features = parse_fridge_features_from_text(text)

            all_products.append({
                "url": purl,
                "name": title,
                "category": "fridges",
                "features": features,
            })

            # debug: pokaż co udało się wyciągnąć
            if features:
                print("    [features]", features)
            else:
                print("    [features] (none found)")

    return all_products


def main():
    start_url = "https://www.mediaexpert.pl/agd/lodowki-i-zamrazarki/lodowki"
    products = scrape_fridges(start_url=start_url, pages=1, limit_per_page=5)

    print("\n[done] total products scraped:", len(products))
    if products:
        print("[done] sample:", products[0]["name"])


if __name__ == "__main__":
    main()
