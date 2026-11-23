"use client";

import { useEffect, useState } from "react";

export default function AccessGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "locked" | "open">("loading");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/premium/access")
      .then((r) => r.json())
      .then((d) => setState(d.authorized ? "open" : "locked"))
      .catch(() => setState("locked"));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = await fetch("/api/premium/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const d = await r.json();
    if (d.ok) setState("open");
    else setError(d.error ?? "Código incorrecto.");
  };

  if (state === "loading") return <div className="card p-8 text-sm text-ink/60">Cargando…</div>;
  if (state === "open") return <>{children}</>;

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md p-8">
      <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Acceso anticipado</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-brand-900">Evaluación completa</h2>
      <p className="mt-2 text-sm text-ink/65">Esta función está en pruebas. Ingresa el código que te compartimos para acceder.</p>
      <input className="input mt-5" placeholder="Código de acceso" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button type="submit" className="btn-primary mt-4 w-full">Entrar</button>
    </form>
  );
}
