import csv
import time
import random
import json
import re

from bs4 import BeautifulSoup

from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager


BASE_URL = "https://www.mediaexpert.pl/agd/lodowki-i-zamrazarki/lodowki"
PAGES_TO_SCRAPE = 3
OUTPUT_FILE = "lodowki_mediaexpert.csv"


def setup_driver(headless: bool = False) -> webdriver.Chrome:
    """Konfiguracja Chrome do scrapingu."""
    options = Options()
    if headless:
        options.add_argument("--headless=new")
    options.add_argument("--disable-blink-features=AutomationControlled")
    options.add_argument("--window-size=1400,900")
    options.add_argument(
        "user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )

    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)
    driver.set_page_load_timeout(45)
    return driver


def accept_cookies_if_present(driver: webdriver.Chrome, timeout: int = 3) -> None:
    """Akceptuje baner cookies jeśli wyskoczy (OneTrust i podobne)."""
    selectors = [
        "#onetrust-accept-btn-handler",
        "button[id*='accept'][id*='cookie']",
        "button[aria-label*='Akcept']",
    ]
    for sel in selectors:
        try:
            btn = WebDriverWait(driver, timeout).until(EC.element_to_be_clickable((By.CSS_SELECTOR, sel)))
            btn.click()
            time.sleep(0.4)
            return
        except Exception:
            continue


def collect_product_links(driver: webdriver.Chrome) -> list[str]:
    """
    Zbiera linki do produktów z listingu.
    Najpewniejsze: brać wszystkie <a> z href zawierającym '/lodowka-'.
    """
    links = set()

    for page in range(1, PAGES_TO_SCRAPE + 1):
        url = f"{BASE_URL}?page={page}"
        print(f"\n[LISTING] Strona {page}: {url}")
        driver.get(url)
        accept_cookies_if_present(driver)

        # Czekamy aż pojawią się linki produktowe
        WebDriverWait(driver, 20).until(
            EC.presence_of_all_elements_located((By.CSS_SELECTOR, "a[href*='/lodowka-']"))
        )

        time.sleep(random.uniform(0.8, 1.6))

        a_tags = driver.find_elements(By.CSS_SELECTOR, "a[href*='/lodowka-']")
        for a in a_tags:
            href = a.get_attribute("href")
            if href and "/lodowki/" in href and "/lodowka-" in href:
                # Ucinamy ewentualne # / parametry śledzące
                href = href.split("#")[0]
                links.add(href)

        print(f"[LISTING] Zebrano linków łącznie: {len(links)}")

    return sorted(links)


def parse_json_ld_product(html: str) -> dict:
    """
    Próbuje wyciągnąć dane z JSON-LD (schema.org Product).
    To jest stabilniejsze niż selektory klas CSS.
    """
    soup = BeautifulSoup(html, "html.parser")
    scripts = soup.find_all("script", type="application/ld+json")

    for s in scripts:
        try:
            data = json.loads(s.get_text(strip=True))
        except Exception:
            continue

        # JSON-LD bywa listą lub obiektem
        candidates = data if isinstance(data, list) else [data]

        for obj in candidates:
            if not isinstance(obj, dict):
                continue

            # czasem Product jest w @graph
            if "@graph" in obj and isinstance(obj["@graph"], list):
                candidates.extend(obj["@graph"])

            if obj.get("@type") == "Product" or (isinstance(obj.get("@type"), list) and "Product" in obj.get("@type")):
                return obj

    return {}


def safe_get_price(product_obj: dict) -> str:
    """Wyciąga cenę z JSON-LD (offers.price)."""
    offers = product_obj.get("offers")
    if isinstance(offers, list) and offers:
        offers = offers[0]
    if isinstance(offers, dict):
        price = offers.get("price") or offers.get("lowPrice") or ""
        return str(price).strip()
    return ""


def get_meta_og_title(html: str) -> str:
    """Fallback tytułu z meta og:title."""
    soup = BeautifulSoup(html, "html.parser")
    tag = soup.find("meta", property="og:title")
    return (tag.get("content", "").strip() if tag else "")


def extract_specs_text(html: str) -> str:
    """
    Minimalistycznie: zbiera krótkie pary 'nazwa parametru: wartość' z sekcji specyfikacji.
    ME ma różne układy, więc robimy heurystykę po tekście.
    """
    soup = BeautifulSoup(html, "html.parser")

    specs = []

    # heurystyka: często specyfikacja to lista / tabela z krótkimi label/value
    # zbierzemy najpierw wszystkie potencjalne wiersze z dwoma spanami/divami obok siebie
    for row in soup.select("li, tr, div"):
        text = row.get_text(" ", strip=True)
        if not text:
            continue
        # filtr: chcemy krótkie parametry, a nie ściany tekstu
        if 8 <= len(text) <= 90 and ":" in text:
            specs.append(text)

    # deduplikacja + ograniczenie długości
    uniq = []
    seen = set()
    for s in specs:
        if s not in seen:
            uniq.append(s)
            seen.add(s)
        if len(uniq) >= 12:
            break

    return ", ".join(uniq)


def scrape_product(driver: webdriver.Chrome, url: str) -> dict:
    """Wchodzi na stronę produktu i wyciąga tytuł, cenę i specyfikację."""
    driver.get(url)
    accept_cookies_if_present(driver)

    # Czekamy aż strona „osiądzie” (h1 albo cokolwiek z head)
    try:
        WebDriverWait(driver, 20).until(EC.presence_of_element_located((By.CSS_SELECTOR, "h1, head")))
    except Exception:
        pass

    time.sleep(random.uniform(0.6, 1.2))

    html = driver.page_source

    product_ld = parse_json_ld_product(html)

    title = (product_ld.get("name", "").strip() if product_ld else "")
    if not title:
        # fallback: h1
        try:
            title = driver.find_element(By.CSS_SELECTOR, "h1").text.strip()
        except Exception:
            title = ""
    if not title:
        title = get_meta_og_title(html)

    price = safe_get_price(product_ld) if product_ld else ""
    if not price:
        # fallback: spróbuj wyłuskać cenę z tekstu strony
        m = re.search(r"(\d[\d\s]{1,6})(?:,|\.)?(\d{0,2})\s*zł", html)
        if m:
            whole = m.group(1).replace(" ", "")
            frac = m.group(2) if m.group(2) else "00"
            price = f"{whole}.{frac}"

    specs = extract_specs_text(html)

    return {
        "Nazwa": title,
        "Cena": price if price else "Brak ceny/Niedostępny",
        "Link": url,
        "Cechy": specs
    }


def main():
    driver = setup_driver(headless=False)

    # 1) linki z listingu
    links = collect_product_links(driver)
    print(f"\nŁącznie linków do produktów: {len(links)}")

    # 2) dane z podstron
    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["Nazwa", "Cena", "Link", "Cechy"], delimiter=";")
        writer.writeheader()

        for i, url in enumerate(links, 1):
            try:
                data = scrape_product(driver, url)
                writer.writerow(data)
                print(f"[{i}/{len(links)}] ✅ {data['Nazwa'][:60]}")
            except Exception as e:
                print(f"[{i}/{len(links)}] ❌ Błąd dla: {url} -> {e}")
                continue

    driver.quit()
    print(f"\nGotowe! Zapisano do: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
