/** Página informativa: markup literal de kfc.com.ec (snapshot del clon). */
import { createFileRoute } from "@tanstack/react-router";
import html from "@/kfc/plantillas/contacto.html?raw";
import { Plantilla } from "@/kfc/Plantilla";

export const Route = createFileRoute("/perfil_/contacto")({ component: () => <Plantilla html={html} /> });
