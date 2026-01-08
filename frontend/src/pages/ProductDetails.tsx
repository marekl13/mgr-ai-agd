import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_BASE_URL } from "../config";

type Feature = { key: string; value: string; unit: string };

type ApiProduct = {
  id: number;
  name: string;
  brand: string;
  model: string;
  category: string;
  price: string | number;
  image_url?: string | null;
  description?: string;
  is_promo?: boolean;
  features?: Feature[];
};

// Czytelne etykiety parametrów (UX + porównywanie)
const FEATURE_LABELS: Record<string, string> = {
  capacity: "Pojemność",
  spin: "Obroty wirowania",
  noise: "Poziom hałasu",
  height: "Wysokość",
  width: "Szerokość",
  depth: "Głębokość",
  nofrost: "No Frost",
  energy_class: "Klasa energetyczna",
};

// Kolejność kluczowych parametrów w tabeli (reszta leci później alfabetycznie)
const FEATURE_ORDER: string[] = [
  "capacity",
  "spin",
  "noise",
  "energy_class",
  "nofrost",
  "height",
  "width",
  "depth",
];

// Czytelne etykiety kategorii
const CATEGORY_LABELS: Record<string, string> = {
  washers: "Pralki",
  fridges: "Lodówki",
  promo: "Promocje",
};

// LocalStorage dla porównywarki (max 3)
const COMPARE_KEY = "compare_ids";
const COMPARE_CAT_KEY = "compare_category";
const COMPARE_MAX = 3;

function readCompareIds(): number[] {
  try {
    const raw = localStorage.getItem(COMPARE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((x) => Number(x)).filter((x) => Number.isFinite(x));
  } catch {
    return [];
  }
}

function writeCompareIds(ids: number[]) {
  localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
}

function readCompareCategory(): string | null {
  try {
    return localStorage.getItem(COMPARE_CAT_KEY);
  } catch {
    return null;
  }
}

function writeCompareCategory(category: string | null) {
  if (!category) {
    localStorage.removeItem(COMPARE_CAT_KEY);
  } else {
    localStorage.setItem(COMPARE_CAT_KEY, category);
  }
}

// Formatowanie wartości tak/nie -> ✅ Tak / ❌ Nie
function formatBoolLike(value: string): "yes" | "no" | null {
  const v = value.trim().toLowerCase();
  const yes = ["tak", "true", "yes", "1", "y", "t"];
  const no = ["nie", "false", "no", "0", "n", "f"];
  if (yes.includes(v)) return "yes";
  if (no.includes(v)) return "no";
  return null;
}

function formatFeatureValue(f: Feature): string {
  // Jeśli wygląda jak boolean i nie ma jednostki -> formatuj jako Tak/Nie
  const boolLike = f.unit?.trim() ? null : formatBoolLike(f.value);
  if (boolLike === "yes") return "✅ Tak";
  if (boolLike === "no") return "❌ Nie";

  // Domyślnie: wartość + jednostka
  return `${f.value}${f.unit ? ` ${f.unit}` : ""}`;
}

export default function ProductDetails() {
  const { id } = useParams();
  const [item, setItem] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Porównywarka: stan i komunikat (max 3)
  const [compareIds, setCompareIds] = useState<number[]>(() => readCompareIds());
  const [compareMsg, setCompareMsg] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`${API_BASE_URL}/api/products/${id}/`, {
          signal: ctrl.signal,
        });

        if (!res.ok) throw new Error(`API error: ${res.status}`);

        const data = (await res.json()) as ApiProduct;
        setItem(data);
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        setError("Nie udało się pobrać szczegółów produktu z backendu.");
        setItem(null);
      } finally {
        setLoading(false);
      }
    }

    if (id) load();
    return () => ctrl.abort();
  }, [id]);

  // Sortowanie parametrów: najpierw FEATURE_ORDER, potem alfabetycznie po etykiecie
  const sortedFeatures = useMemo(() => {
    const features = item?.features ? [...item.features] : [];
    const orderIndex = new Map(FEATURE_ORDER.map((k, i) => [k, i]));

    features.sort((a, b) => {
      const ia = orderIndex.has(a.key) ? (orderIndex.get(a.key) as number) : 9999;
      const ib = orderIndex.has(b.key) ? (orderIndex.get(b.key) as number) : 9999;
      if (ia !== ib) return ia - ib;

      const la = (FEATURE_LABELS[a.key] || a.key).toLowerCase();
      const lb = (FEATURE_LABELS[b.key] || b.key).toLowerCase();
      return la.localeCompare(lb);
    });

    return features;
  }, [item]);

  if (loading) return <div className="empty">Ładowanie szczegółów produktu...</div>;
  if (error) return <div className="empty">{error}</div>;
  if (!item) return <div className="empty">Brak danych produktu.</div>;

  const priceNum = typeof item.price === "string" ? Number(item.price) : item.price;
  const categoryLabel = CATEGORY_LABELS[item.category] || item.category;

  const currentId = Number(item.id);
  const inCompare = compareIds.includes(currentId);

  function toggleCompare() {
    setCompareMsg(null);

    // ✅ Zabezpieczenie dla TS + runtime (gdyby klik poszedł zanim item się ustawi)
    const product = item;
    if (!product) return;

    // Odświeżamy z localStorage (na wypadek kilku kart)
    const ids = readCompareIds();
    const exists = ids.includes(currentId);

    // Jeśli produkt już jest w porównaniu -> usuwamy go
    if (exists) {
      const next = ids.filter((x) => x !== currentId);
      writeCompareIds(next);
      setCompareIds(next);

      // Jeśli po usunięciu lista jest pusta, to czyścimy też kategorię porównania
      if (next.length === 0) writeCompareCategory(null);

      setCompareMsg("Usunięto z porównania.");
      return;
    }

    // Zabezpieczenie: max 3 produkty
    if (ids.length >= COMPARE_MAX) {
      setCompareMsg(`Możesz porównać maksymalnie ${COMPARE_MAX} produkty.`);
      return;
    }

    // Zabezpieczenie: nie mieszamy kategorii
    const compareCategory = readCompareCategory();
    if (compareCategory && compareCategory !== product.category) {
      const currentCat = CATEGORY_LABELS[product.category] || product.category;
      const lockedCat = CATEGORY_LABELS[compareCategory] || compareCategory;

      setCompareMsg(
        `Nie możesz mieszać kategorii. Porównanie jest ustawione na: ${lockedCat}. Ten produkt to: ${currentCat}.`
      );
      return;
    }

    // Dodajemy produkt i ustawiamy kategorię porównania, jeśli to pierwszy element
    const next = [...ids, currentId];
    writeCompareIds(next);
    setCompareIds(next);

    if (!compareCategory) writeCompareCategory(product.category);

    setCompareMsg("Dodano do porównania.");
  }

  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">{item.name}</h1>
        <div className="page__meta">
          <Link to="/products" style={{ textDecoration: "underline" }}>
            ← Wróć do listy
          </Link>
        </div>
      </div>

      <div className="details">
        <div
          className="details__img"
          style={{
            backgroundImage: item.image_url ? `url(${item.image_url})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
            position: "relative",
          }}
        >
          {!item.image_url && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(255,255,255,0.45)",
                fontSize: 14,
              }}
            >
              Brak zdjęcia
            </div>
          )}
        </div>

        <div className="details__info">
          <div className="details__price">
            {Number.isFinite(priceNum) ? priceNum.toLocaleString("pl-PL") : item.price} zł
          </div>

          <div className="details__meta">
            {(item.brand || item.model) && (
              <div>
                <b>Marka/Model:</b> {item.brand} {item.model}
              </div>
            )}
            <div>
              <b>Kategoria:</b> {categoryLabel}
            </div>
            {item.is_promo ? (
              <div>
                <b>Promocja:</b> tak
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
            <button className="btn btn--primary" type="button">
              Dodaj do koszyka
            </button>

            <button className="btn btn--ghost" type="button" onClick={toggleCompare}>
              {inCompare ? "Usuń z porównania" : "Dodaj do porównania"}
              <span style={{ opacity: 0.75, marginLeft: 6 }}>
                ({compareIds.length}/{COMPARE_MAX})
              </span>
            </button>
          </div>

          {compareMsg ? (
            <div style={{ marginBottom: 10, color: "rgba(255,255,255,0.75)", fontSize: 13 }}>
              {compareMsg}
            </div>
          ) : null}

          {item.description ? (
            <div className="details__desc">
              <h3>Opis</h3>
              <p>{item.description}</p>
            </div>
          ) : null}

          <div className="details__features">
            <h3>Parametry</h3>
            {sortedFeatures.length > 0 ? (
              <div className="featuresTable">
                {sortedFeatures.map((f, idx) => (
                  <div key={idx} className="featuresRow">
                    <div className="featuresKey">{FEATURE_LABELS[f.key] || f.key}</div>
                    <div className="featuresVal">{formatFeatureValue(f)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">Brak parametrów.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
