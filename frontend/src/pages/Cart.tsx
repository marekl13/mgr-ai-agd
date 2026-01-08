export default function Cart() {
  return (
    <div className="page">
      <div className="page__head">
        <h1 className="page__title">Koszyk</h1>
        <div className="page__meta">Na razie wersja demo (w kolejnym kroku podpinamy stan i API).</div>
      </div>

      <div className="panel">
        <div className="panel__row">
          <div>Produkt demo</div>
          <div>1 szt.</div>
          <div>1999 zł</div>
        </div>
        <div className="panel__footer">
          <div className="panel__total">Suma: 1999 zł</div>
          <button className="btn btn--primary" type="button">Przejdź do płatności</button>
        </div>
      </div>
    </div>
  );
}
