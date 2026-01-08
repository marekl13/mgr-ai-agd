import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">404</h1>
        <div className="page__meta">Nie znaleziono strony.</div>
      </div>
      <Link className="btn btn--ghost" to="/">
        Wróć na stronę główną
      </Link>
    </div>
  );
}
