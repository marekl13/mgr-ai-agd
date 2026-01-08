import { useState } from "react";
import "./chatWidget.css";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ from: "user" | "bot"; text: string }[]>([
    { from: "bot", text: "Cześć! Mogę pomóc dobrać produkt albo porównać modele. 🙂" },
  ]);
  const [input, setInput] = useState("");

  function send() {
    const text = input.trim();
    if (!text) return;

    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");

    setTimeout(() => {
      setMessages((m) => [...m, { from: "bot", text: "Wersja demo. Backend i RAG podpinamy w kolejnym kroku." }]);
    }, 400);
  }

  return (
    <>
      <button className="chatFab" onClick={() => setOpen((v) => !v)} aria-label="Czat">
        💬
      </button>

      {open && (
        <div className="chatPanel" role="dialog" aria-label="Asystent AI">
          <div className="chatPanel__head">
            <div>
              <div className="chatPanel__title">Asystent AI</div>
              <div className="chatPanel__subtitle">Dobór i porównanie produktów</div>
            </div>
            <button className="chatPanel__close" onClick={() => setOpen(false)} aria-label="Zamknij">
              ✕
            </button>
          </div>

          <div className="chatPanel__body">
            {messages.map((m, idx) => (
              <div key={idx} className={m.from === "user" ? "msg msg--user" : "msg msg--bot"}>
                {m.text}
              </div>
            ))}
          </div>

          <div className="chatPanel__inputRow">
            <input
              className="chatPanel__input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Napisz wiadomość..."
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
            />
            <button className="chatPanel__send" onClick={send}>
              Wyślij
            </button>
          </div>
        </div>
      )}
    </>
  );
}
