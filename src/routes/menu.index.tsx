import { createFileRoute } from "@tanstack/react-router";
import { PaginaMenu } from "@/kfc/Menu";

export const Route = createFileRoute("/menu/")({ component: () => <PaginaMenu /> });
