/** Página informativa: markup literal de kfc.com.ec (snapshot del clon). */
import { createFileRoute } from "@tanstack/react-router";
import html from "@/kfc/plantillas/privacidad.html?raw";
import { Plantilla } from "@/kfc/Plantilla";

export const Route = createFileRoute("/politicadeprivacidad")({ component: () => <Plantilla html={html} /> });
