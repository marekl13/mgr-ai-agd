import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import ChatWidget from "../components/ChatWidget/ChatWidget";

const COMPARE_KEY = "compare_ids";
const COMPARE_CAT_KEY = "compare_category";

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

function readCompareCategory(): string | null {
  try {
    return localStorage.getItem(COMPARE_CAT_KEY);
  } catch {
    return null;
  }
}

const CATEGORY_LABELS: Record<string, string> = {
  washers: "Pralki",
  fridges: "Lodówki",
  promo: "Promocje",
};


export default function ShopLayout() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [compareCount, setCompareCount] = useState<number>(() => readCompareIds().length);
  const [compareCat, setCompareCat] = useState<string | null>(() => readCompareCategory());

  useEffect(() => {
    // Aktualizacja gdy localStorage zmienia się w tej samej karcie (np. po kliknięciu w ProductDetails)
    const onStorage = () => {
      setCompareCount(readCompareIds().length);
      setCompareCat(readCompareCategory());
    };

    window.addEventListener("storage", onStorage);

    const interval = window.setInterval(onStorage, 400);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(interval);
    };
  }, []);



function onSearch(e: FormEvent) {
  e.preventDefault();
  const query = q.trim();
  navigate(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
}


  return (
    <div className="app">
      <header className="header">
        <div className="header__top">
          <Link to="/" className="brand">
            <span className="brand__logo">AI</span>
            <span className="brand__name">AGD</span>
            <span className="brand__tag">asystent zakupowy</span>
          </Link>

          <form className="search" onSubmit={onSearch}>
            <input
              className="search__input"
              placeholder="Szukaj: np. pralka 8kg, lodówka no frost..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button className="search__btn" type="submit" aria-label="Szukaj">
              🔎
            </button>
          </form>

          <div className="header__actions">
            <Link to="/login" className="header__link">
              Zaloguj
            </Link>
            <Link to="/register" className="header__link">
              Rejestracja
            </Link>
            <Link
              to="/compare"
              className={`compareBtn ${compareCount > 0 ? "compareBtn--active" : ""}`}
              title="Porównaj produkty"
            >
              <span className="compareBtn__icon" aria-hidden="true">⟷</span>
              <span className="compareBtn__text">Porównaj</span>

              {compareCount > 0 && (
                <span className="compareBtn__badge">
                  {compareCount}/3{compareCat ? ` • ${CATEGORY_LABELS[compareCat] || compareCat}` : ""}
                </span>
              )}
            </Link>


            <Link to="/cart" className="header__icon" aria-label="Koszyk">
              🛒
            </Link>

          </div>
        </div>

        <nav className="nav">
          <NavLink
            to="/products?cat=washers"
            className={({ isActive }) => (isActive ? "nav__link nav__link--active" : "nav__link")}
          >
            Pralki
          </NavLink>
          <NavLink
            to="/products?cat=fridges"
            className={({ isActive }) => (isActive ? "nav__link nav__link--active" : "nav__link")}
          >
            Lodówki
          </NavLink>

          <NavLink
            to="/products?cat=promo"
            className={({ isActive }) => (isActive ? "nav__link nav__link--active" : "nav__link")}
          >
            Promocje
          </NavLink>
        </nav>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <div>© {new Date().getFullYear()} Sklep demo — praca mgr</div>
          <div className="footer__muted">Django + React + RAG</div>
        </div>
      </footer>

      <ChatWidget />
    </div>
  );
}
