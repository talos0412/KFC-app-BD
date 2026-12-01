/**
 * Ingresar: markup literal de la SignInPage de kfc.com.ec.
 * "Continuar con correo electrónico" despliega el formulario (login / registro contra Main, BD de identidad).
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import html from "@/kfc/plantillas/login.html?raw";
import { api } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { Plantilla } from "@/kfc/Plantilla";
import { BTN_ROJO } from "@/kfc/ui";

export const Route = createFileRoute("/autorizacion/iniciar-sesion")({ component: Login });

const INPUT = "TextInput__input input !border-transparent !bg-transparent px-0 text-typography !shadow-none !ring-0 placeholder:text-typography-low-contrast hover:!border-transparent focus:!border-transparent focus:!shadow-none focus:!ring-0 focus-within:!border-transparent focus-within:!shadow-none";

function Campo({ id, label, ...p }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="TextInput input-wrapper Input field-outlined">
      <label className="TextInput__label input-label text-xs font-normal leading-4 text-typography-low-contrast font-kfc-sans-light" htmlFor={id}>{label}</label>
      <input id={id} className={INPUT} {...p} />
    </div>
  );
}

function Login() {
  const [destino, setDestino] = useState<Element | null>(null);
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [aviso, setAviso] = useState("");
  const [f, setF] = useState({ email: "", clave: "", nombre: "", apellido: "", telefono: "" });
  const [error, setError] = useState("");
  const { recargarUsuario, carrito } = useEstado();
  const navigate = useNavigate();
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api(modo === "login" ? "/auth/login" : "/auth/registro", { method: "POST", body: f });
      recargarUsuario();
      navigate({ to: carrito.length ? "/checkout" : "/perfil" });
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <>
      <Plantilla html={html} alMontar={(el) => {
        const back = el.querySelector(".Back") as HTMLElement | null;
        if (back) { back.dataset.propio = "1"; back.onclick = () => router.history.back(); }
        const grupo = el.querySelector(".AuthProvidersPanel .\\@container") as HTMLElement;
        const [g, fb, correo] = [...grupo.querySelectorAll("button")] as HTMLButtonElement[];
        const noDisp = () => setAviso("En este proyecto académico el ingreso es con correo electrónico (cuentas guardadas en la BD Main).");
        g.onclick = noDisp; fb.onclick = noDisp;
        let cont = el.querySelector("[data-form-correo]");
        if (!cont) { cont = document.createElement("div"); (cont as HTMLElement).dataset.formCorreo = "1"; grupo.after(cont); }
        correo.onclick = () => { grupo.style.display = "none"; setDestino(cont); };
      }} />
      {destino && createPortal(
        <form className="flex flex-col gap-4 font-kfc-sans-regular" onSubmit={enviar}>
          {modo === "registro" && (
            <>
              <Campo id="nombre" label="Nombre" placeholder="Nombre" value={f.nombre} onChange={set("nombre")} required maxLength={80} />
              <Campo id="apellido" label="Apellido" placeholder="Apellido" value={f.apellido} onChange={set("apellido")} required maxLength={80} />
              <Campo id="telefono" label="Celular" placeholder="09 9201 3004" value={f.telefono} onChange={set("telefono")} maxLength={30} />
            </>
          )}
          <Campo id="email" label="Correo electrónico" type="email" placeholder="hola@email.com" value={f.email} onChange={set("email")} required autoComplete="email" />
          <Campo id="clave" label="Contraseña" type="password" placeholder="Mínimo 8 caracteres" value={f.clave} onChange={set("clave")} required minLength={8} autoComplete={modo === "login" ? "current-password" : "new-password"} />
          {error && <p className="text-typography-accent text-sm">{error}</p>}
          <button className={BTN_ROJO + " w-full"} style={{ gap: 8 }} type="submit">{modo === "login" ? "Ingresar" : "Crear cuenta"}</button>
          <p className="text-center text-sm">
            {modo === "login" ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
            <a className="text-typography-accent cursor-pointer" onClick={() => { setModo(modo === "login" ? "registro" : "login"); setError(""); }}>{modo === "login" ? "Regístrate" : "Ingresa"}</a>
          </p>
        </form>, destino)}
      {aviso && !destino && <p className="font-kfc-sans-regular text-sm text-center" style={{ position: "fixed", left: 16, bottom: 16, maxWidth: 420, background: "#000", color: "#fff", padding: 12, borderRadius: 4 }}>{aviso}</p>}
    </>
  );
}
