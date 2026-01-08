import { Link } from "react-router-dom";

export default function Register() {
  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">Rejestracja</h1>
        <div className="page__meta">Wersja demo — w kolejnym kroku podpinamy endpoint rejestracji w Django.</div>
      </div>

      <div className="auth">
        <label className="field">
          <span className="field__label">Imię</span>
          <input className="field__input" placeholder="np. Marek" />
        </label>

        <label className="field">
          <span className="field__label">E-mail</span>
          <input className="field__input" placeholder="np. marek@demo.pl" />
        </label>

        <label className="field">
          <span className="field__label">Hasło</span>
          <input className="field__input" type="password" placeholder="••••••••" />
        </label>

        <button className="btn btn--primary" type="button">
          Załóż konto
        </button>

        <div style={{ marginTop: 12, color: "rgba(255,255,255,0.7)", fontSize: 13 }}>
          Masz już konto? <Link to="/login" style={{ textDecoration: "underline" }}>Zaloguj się</Link>
        </div>
      </div>
    </div>
  );
}
