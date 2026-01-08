import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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
  is_promo?: boolean;
  features?: Feature[];
};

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

const CATEGORY_LABELS: Record<string, string> = {
  washers: "Pralki",
  fridges: "Lodówki",
  promo: "Promocje",
};

const COMPARE_KEY = "compare_ids";
const COMPARE_CAT_KEY = "compare_category";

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

function formatBoolLike(value: string): "yes" | "no" | null {
  const v = value.trim().toLowerCase();
  const yes = ["tak", "true", "yes", "1", "y", "t"];
  const no = ["nie", "false", "no", "0", "n", "f"];
  if (yes.includes(v)) return "yes";
  if (no.includes(v)) return "no";
  return null;
}

function formatFeatureValue(f: Feature): string {
  const boolLike = f.unit?.trim() ? null : formatBoolLike(f.value);
  if (boolLike === "yes") return "✅ Tak";
  if (boolLike === "no") return "❌ Nie";
  return `${f.value}${f.unit ? ` ${f.unit}` : ""}`;
}

export default function Compare() {
  const [ids, setIds] = useState<number[]>(() => readCompareIds());
  const [items, setItems] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryWarning, setCategoryWarning] = useState<string | null>(null);

  // Pobieramy produkty po ID
  useEffect(() => {
    const ctrl = new AbortController();

    async function load() {
      try {
        setError(null);

        // Jak nic nie porównujemy, czyścimy też kategorię porównania
        if (ids.length === 0) {
          setItems([]);
          setCategoryWarning(null);
          writeCompareCategory(null);
          return;
        }

        setLoading(true);

        // Fetch równoległy: /api/products/<id>/
        const results = await Promise.all(
          ids.map(async (id) => {
            const res = await fetch(`${API_BASE_URL}/api/products/${id}/`, { signal: ctrl.signal });
            if (!res.ok) throw new Error(`API error: ${res.status}`);
            return (await res.json()) as ApiProduct;
          })
        );

        setItems(results);

        // Sprawdzenie czy nie mamy "mixu" kategorii w porównaniu (np. stare dane z localStorage)
        const uniqueCats = Array.from(new Set(results.map((p) => p.category)));

        if (uniqueCats.length > 1) {
          setCategoryWarning(
            "W porównaniu są produkty z różnych kategorii. Dla czytelności porównanie powinno dotyczyć jednej kategorii."
          );
        } else {
          setCategoryWarning(null);
          // Utrzymujemy spójność z logiką w ProductDetails.tsx
          writeCompareCategory(uniqueCats[0] || null);
        }
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        setError("Nie udało się pobrać produktów do porównania.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => ctrl.abort();
  }, [ids]);

  function removeFromCompare(productId: number) {
    const next = ids.filter((x) => x !== productId);
    writeCompareIds(next);

    // Jak usuwamy ostatni produkt, to czyścimy też kategorię
    if (next.length === 0) {
      writeCompareCategory(null);
      setCategoryWarning(null);
    }

    setIds(next);
  }

  function clearCompare() {
    writeCompareIds([]);
    writeCompareCategory(null);
    setCategoryWarning(null);
    setIds([]);
  }

  // Zbuduj mapy cech: productId -> { key: Feature }
  const featureMaps = useMemo(() => {
    const maps = new Map<number, Map<string, Feature>>();
    items.forEach((p) => {
      const m = new Map<string, Feature>();
      (p.features || []).forEach((f) => m.set(f.key, f));
      maps.set(p.id, m);
    });
    return maps;
  }, [items]);

  // Zbierz wszystkie klucze cech, posortuj: FEATURE_ORDER potem alfabetycznie po etykiecie
  const allFeatureKeys = useMemo(() => {
    const set = new Set<string>();
    items.forEach((p) => (p.features || []).forEach((f) => set.add(f.key)));

    const keys = Array.from(set);
    const orderIndex = new Map(FEATURE_ORDER.map((k, i) => [k, i]));

    keys.sort((a, b) => {
      const ia = orderIndex.has(a) ? (orderIndex.get(a) as number) : 9999;
      const ib = orderIndex.has(b) ? (orderIndex.get(b) as number) : 9999;
      if (ia !== ib) return ia - ib;

      const la = (FEATURE_LABELS[a] || a).toLowerCase();
      const lb = (FEATURE_LABELS[b] || b).toLowerCase();
      return la.localeCompare(lb);
    });

    return keys;
  }, [items]);

  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">Porównanie</h1>
        <div className="page__meta">
          <Link to="/products" style={{ textDecoration: "underline" }}>
            ← Wróć do listy produktów
          </Link>
        </div>
      </div>

      {ids.length === 0 && (
        <div className="empty">
          Brak produktów do porównania. Wejdź w produkt i kliknij „Dodaj do porównania”.
        </div>
      )}

      {loading && <div className="empty">Ładowanie porównania...</div>}
      {error && <div className="empty">{error}</div>}

      {!loading && !error && ids.length > 0 && (
        <>
          {categoryWarning ? (
            <div style={{ marginBottom: 12, color: "rgba(255,255,255,0.75)", fontSize: 13 }}>
              {categoryWarning}
              <div style={{ marginTop: 8, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  className="btn btn--sm btn--ghost"
                  type="button"
                  onClick={() => {
                    // Zostawiamy tylko kategorię pierwszego produktu
                    const keepCat = items[0]?.category;
                    if (!keepCat) return;

                    const keepIds = items.filter((p) => p.category === keepCat).map((p) => p.id);
                    writeCompareIds(keepIds);
                    writeCompareCategory(keepCat);
                    setIds(keepIds);
                    setCategoryWarning(null);
                  }}
                >
                  Zostaw tylko 1 kategorię
                </button>

                <button className="btn btn--sm btn--ghost" type="button" onClick={clearCompare}>
                  Wyczyść porównanie
                </button>
              </div>
            </div>
          ) : null}

          <div className="compareTop">
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
              Produkty: <b>{items.length}</b>
              {readCompareCategory()
                ? ` • Kategoria: ${CATEGORY_LABELS[readCompareCategory() as string] || readCompareCategory()}`
                : ""}
            </div>

            <button className="btn btn--sm btn--ghost" type="button" onClick={clearCompare}>
              Wyczyść porównanie
            </button>
          </div>

          <div className="compareTableWrap">
            <table className="compareTable">
              <thead>
                <tr>
                  <th>Parametr</th>
                  {items.map((p) => (
                    <th key={p.id}>
                      <div className="compareHead">
                        <div className="compareName">{p.name}</div>
                        <div className="compareSub">
                          {CATEGORY_LABELS[p.category] || p.category}
                          {p.brand || p.model ? ` • ${p.brand} ${p.model}` : ""}
                        </div>
                        <div className="comparePrice">
                          {(typeof p.price === "string" ? Number(p.price) : p.price).toLocaleString(
                            "pl-PL"
                          )}{" "}
                          zł
                        </div>

                        <div className="compareActions">
                          <Link className="btn btn--sm btn--ghost" to={`/products/${p.id}`}>
                            Szczegóły
                          </Link>
                          <button
                            className="btn btn--sm btn--ghost"
                            type="button"
                            onClick={() => removeFromCompare(p.id)}
                          >
                            Usuń
                          </button>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {allFeatureKeys.map((key) => (
                  <tr key={key}>
                    <td className="compareKey">{FEATURE_LABELS[key] || key}</td>
                    {items.map((p) => {
                      const m = featureMaps.get(p.id);
                      const f = m?.get(key);
                      return <td key={`${p.id}-${key}`}>{f ? formatFeatureValue(f) : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
