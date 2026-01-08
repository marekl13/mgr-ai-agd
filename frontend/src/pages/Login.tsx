export default function Login() {
  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">Logowanie</h1>
        <div className="page__meta">Wersja demo — w kolejnym kroku podpinamy JWT z Django.</div>
      </div>

      <div className="auth">
        <label className="field">
          <span className="field__label">E-mail</span>
          <input className="field__input" placeholder="np. jan@demo.pl" />
        </label>

        <label className="field">
          <span className="field__label">Hasło</span>
          <input className="field__input" type="password" placeholder="••••••••" />
        </label>

        <button className="btn btn--primary" type="button">
          Zaloguj
        </button>
      </div>
    </div>
  );
}
