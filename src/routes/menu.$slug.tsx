import { createFileRoute } from "@tanstack/react-router";
import { PaginaCategoria } from "@/kfc/Menu";

export const Route = createFileRoute("/menu/$slug")({ component: Categoria });

function Categoria() {
  const { slug } = Route.useParams();
  return <PaginaCategoria slug={slug} />;
}
