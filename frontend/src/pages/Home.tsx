import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="home">
      <section className="hero hero--full">
        <div className="hero__left">
          <div className="hero__badge">Demo • tylko AGD</div>
          <h1 className="hero__title">Lodówki i pralki — proste porównywanie modeli</h1>
          <p className="hero__text">
            Wersja do pracy magisterskiej: katalog produktów z bazy + asystent AI z RAG, który rekomenduje i porównuje
            urządzenia na podstawie parametrów.
          </p>
          <div className="hero__actions">
            <Link to="/products?cat=washers" className="btn btn--primary">
              Przeglądaj pralki
            </Link>
            <Link to="/products?cat=fridges" className="btn btn--ghost">
              Przeglądaj lodówki
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Sekcja pod promocje</h2>
          <Link to="/products?cat=promo" className="section__link">
            Zobacz wszystko →
          </Link>
        </div>

        <div className="cards cards--wide">
          <div className="card">
            <div className="card__img" />
            <div className="card__body">
              <div className="card__title">Promocje</div>
              <div className="card__text">
                Miejsce na wyróżnione produkty + info o promocjach. Docelowo: produkty z backendu oznaczone jako promo.
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__img" />
            <div className="card__body">
              <div className="card__title">Polecane przez asystenta</div>
              <div className="card__text">
                Docelowo: asystent AI (RAG) pokazuje 2–3 modele na podstawie trendów / zapytań użytkowników.
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
