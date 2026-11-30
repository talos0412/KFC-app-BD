import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import first from "@/assets/kfc/banner-1.webp.asset.json";
import second from "@/assets/kfc/banner-3.webp.asset.json";
import mobile from "@/assets/kfc/banner-mobile-1.webp.asset.json";
const slides = [{ image: first.url, mobile: mobile.url, alt: "Promoción del menú KFC", category: "hamburguesas-y-twisters" }, { image: second.url, mobile: second.url, alt: "Descubre los combos KFC", category: "combos" }];
export function PromoCarousel() {
  const [index, setIndex] = useState(0); const slide = slides[index];
  const change = (n: number) => setIndex((n + slides.length) % slides.length);
  return <section aria-roledescription="carrusel" aria-label="Promociones de referencia" className="relative overflow-hidden bg-primary" onKeyDown={e => { if (e.key === "ArrowLeft") change(index - 1); if (e.key === "ArrowRight") change(index + 1); }}>
    <Link to="/menu/$category" params={{ category: slide.category }} aria-label={`${slide.alt}: explorar productos`}><picture><source media="(max-width: 767px)" srcSet={slide.mobile} /><img src={slide.image} alt={slide.alt} fetchPriority="high" className="aspect-[600/360] w-full object-cover md:aspect-[1440/460]" /></picture></Link>
    <button type="button" onClick={() => change(index - 1)} aria-label="Promoción anterior" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink shadow hover:bg-white md:left-6"><ChevronLeft /></button><button type="button" onClick={() => change(index + 1)} aria-label="Siguiente promoción" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink shadow hover:bg-white md:right-6"><ChevronRight /></button>
    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-black/25 px-2 md:bottom-5">{slides.map((_, i) => <button key={i} aria-label={`Ver promoción ${i + 1}`} aria-current={i === index ? 'true' : undefined} onClick={() => change(i)} className="flex size-8 items-center justify-center"><span className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/50"}`} /></button>)}</div><span aria-live="polite" className="sr-only">Promoción {index + 1} de {slides.length}</span>
  </section>;
}
