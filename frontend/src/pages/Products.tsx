import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_BASE_URL } from "../config";

type ApiProduct = {
  id: number;
  name: string;
  price: number;
  category: "washers" | "fridges" | "promo";
  image_url?: string | null;
};

export default function Products() {
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim();
  const cat = (params.get("cat") || "").trim();

  const [items, setItems] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (cat) sp.set("cat", cat);
    return sp.toString();
  }, [q, cat]);

  useEffect(() => {
    const ctrl = new AbortController();

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const url = `${API_BASE_URL}/api/products/${queryString ? `?${queryString}` : ""}`;
        const res = await fetch(url, { signal: ctrl.signal });

        if (!res.ok) {
          throw new Error(`API error: ${res.status}`);
        }

        const data = (await res.json()) as ApiProduct[];
        setItems(data);
      } catch (e: any) {
        if (e?.name === "AbortError") return;
        setError("Nie udało się pobrać produktów z backendu (Django).");
        setItems([]);
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => ctrl.abort();
  }, [queryString]);

  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">Produkty</h1>
        <div className="page__meta">
          {cat ? `Kategoria: ${cat}` : "Wszystkie"}
          {q ? ` • Szukasz: "${q}"` : ""}
        </div>
      </div>

      {loading && <div className="empty">Ładowanie produktów...</div>}
      {error && <div className="empty">{error}</div>}

      {!loading && !error && (
        <div className="products">
          {items.map((p) => (
            <div key={p.id} className="product">
              <div
                className="product__img"
                style={{
                  backgroundImage: p.image_url ? `url(${p.image_url})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              />
              <div className="product__body">
                <div className="product__name">{p.name}</div>
                <div className="product__price">{p.price.toLocaleString("pl-PL")} zł</div>
                <div className="product__actions">
                  <Link className="btn btn--sm btn--ghost" to={`/products/${p.id}`}>
                     Zobacz
                  </Link>

                  <button className="btn btn--sm btn--primary" type="button">
                    Dodaj do koszyka
                 </button>
                </div>
              </div>
            </div>
          ))}

          {items.length === 0 && <div className="empty">Brak wyników.</div>}
        </div>
      )}
    </div>
  );
}
