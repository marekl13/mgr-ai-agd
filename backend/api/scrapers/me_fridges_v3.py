import csv
import time
import random
import undetected_chromedriver as uc
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

# --- KONFIGURACJA ---
BASE_URL = "https://www.mediaexpert.pl/agd/lodowki-i-zamrazarki/lodowki"
PAGES_TO_SCRAPE = 2
OUTPUT_FILE = "lodowki_final.csv"

def scrape_data():
    # Konfiguracja undetected-chromedriver
    options = uc.ChromeOptions()
    # Opcjonalnie: ukrywanie paska "Chrome jest sterowany..." (chociaż uc robi to sam)
    # options.add_argument("--headless") # W undetected lepiej nie używać headless na start
    
    print("Uruchamiam przeglądarkę w trybie STEALTH...")
    driver = uc.Chrome(options=options)

    try:
        with open(OUTPUT_FILE, mode='w', newline='', encoding='utf-8') as file:
            writer = csv.writer(file, delimiter=';')
            writer.writerow(["Nazwa", "Cena", "Link", "Cechy"])

            for page in range(1, PAGES_TO_SCRAPE + 1):
                url = f"{BASE_URL}?page={page}"
                print(f"--- Wchodzę na stronę: {page} ---")
                driver.get(url)
                
                # Czekamy dłużej na pierwsze załadowanie (MediaExpert jest ciężki)
                time.sleep(random.uniform(5, 8))
                
                # Zamykanie cookies (jeśli jest)
                try:
                    btns = driver.find_elements(By.XPATH, "//button[contains(text(), 'Akceptuj') or contains(text(), 'Przejdź')]")
                    if btns:
                        btns[0].click()
                        print("Zamknięto cookies.")
                        time.sleep(1)
                except:
                    pass

                # Scrollowanie (wolne i "ludzkie")
                print("Scrolluję...")
                for i in range(1, 15):
                    driver.execute_script(f"window.scrollTo(0, {i * 400});")
                    time.sleep(random.uniform(0.2, 0.5))
                
                # Dajemy czas na 'settle down' po scrollu
                time.sleep(3)

                # --- NOWE PODEJŚCIE DO SELEKTORÓW ---
                # Zamiast szukać głównego pudełka, szukamy wszystkich elementów z ceną,
                # a potem idziemy "do góry" do rodzica, żeby znaleźć tytuł.
                
                # Szukamy kontenerów, które mają w sobie klasę 'offer-box' (częściowa nazwa)
                # Media Expert używa klas typu 'is-n-offer-box', 'c-offerBox' itp.
                offer_boxes = driver.find_elements(By.XPATH, "//div[contains(@class, 'offer-box')]")
                
                if not offer_boxes:
                    # Fallback: szukajmy po prostu divów z atrybutem data-v (Vue.js)
                    # To ryzykowne, ale czasem konieczne. Spróbujmy znaleźć po prostu linki produktów.
                    print("Szukam alternatywną metodą...")
                    offer_boxes = driver.find_elements(By.CSS_SELECTOR, "div[data-box-name='Items Container'] > div")

                print(f"Znaleziono potencjalnych produktów: {len(offer_boxes)}")

                if len(offer_boxes) == 0:
                    print("!!! ALARM: Nie widzę produktów. Robię zrzut ekranu 'debug_error.png'")
                    driver.save_screenshot("debug_error.png")
                    continue

                for box in offer_boxes:
                    try:
                        # Tytuł i Link
                        # Szukamy h2 wewnątrz tego boxa
                        title_el = box.find_element(By.CSS_SELECTOR, "h2 a")
                        title = title_el.text.strip()
                        link = title_el.get_attribute("href")

                        # Cena
                        try:
                            # Szukamy czegokolwiek co wygląda na cenę wewnątrz boxa
                            price_el = box.find_element(By.CSS_SELECTOR, "[class*='price_price']") # Zawiera 'price_price' w nazwie klasy
                            price = price_el.text.strip().replace("\xa0", "").replace("zł", "")
                        except:
                            price = "0"

                        # Cechy
                        features_str = ""
                        try:
                            # Szukamy listy cech
                            feats = box.find_elements(By.CSS_SELECTOR, "li")
                            valid_feats = [f.text for f in feats if len(f.text) > 3 and ":" in f.text] # Filtrowanie śmieci
                            features_str = " | ".join(valid_feats)
                        except:
                            pass

                        if title and link:
                            writer.writerow([title, price, link, features_str])
                            # print(f"  > {title[:30]}... {price}")

                    except Exception as e:
                        continue # Pomijamy błędy pojedynczych kafelków

    except Exception as e:
        print(f"Krytyczny błąd: {e}")
    finally:
        driver.quit()
        print(f"\nKoniec. Sprawdź {OUTPUT_FILE}")

if __name__ == "__main__":
    scrape_data()