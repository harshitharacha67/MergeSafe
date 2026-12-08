import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { state } from "./state";

export function useMotion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // One clock: GSAP's ticker drives Lenis so scroll and tweens never drift apart.
    const lenis = calm ? null : new Lenis();
    const tick = (t: number) => lenis?.raf(t * 1000);
    lenis?.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    const ctx = gsap.context(() => {
      // scrub: 1 gives the liquid a second of weight behind the scrollbar
      gsap.to(state, { progress: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: calm || 1 } });
      if (!calm) gsap.utils.toArray<HTMLElement>("section").forEach((s) =>
        gsap.from(s.querySelectorAll(".line"), { yPercent: 60, opacity: 0, stagger: 0.12, ease: "expo.out", duration: 1.2,
          scrollTrigger: { trigger: s, start: "top 65%" } }));
    });
    // Park the 3D opposite each section's text, and add scroll-linked depth.
    const fx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-side]").forEach((s) =>
        ScrollTrigger.create({ trigger: s, start: "top center", end: "bottom center",
          onToggle: (t) => { if (t.isActive) { state.side = Number(s.dataset.side); state.lift = Number(s.dataset.lift ?? 0); } } }));
      if (calm) return;
      gsap.utils.toArray<HTMLElement>(".chip").forEach((c, i) =>
        gsap.fromTo(c, { y: 260 + (i % 3) * 90, rotateY: -50, rotateZ: -8, opacity: 0 },
          { y: -160 - (i % 3) * 60, rotateY: 35, rotateZ: 6, opacity: 1, ease: "none",
            scrollTrigger: { trigger: c.closest("section"), start: "top bottom", end: "bottom top", scrub: 1 } }));
      gsap.utils.toArray<HTMLElement>(".marquee").forEach((m, i) =>
        gsap.fromTo(m, { xPercent: i % 2 ? -40 : 0 }, { xPercent: i % 2 ? 0 : -40, ease: "none",
          scrollTrigger: { trigger: m.parentElement, start: "top bottom", end: "bottom top", scrub: 1 } }));
    });
    let down = false, last = 0;
    const move = (e: PointerEvent) => {
      const h = innerHeight;
      state.x = (e.clientX * 2 - innerWidth) / h;
      state.y = (h - e.clientY * 2) / h;
      if (down) state.spin += (e.clientX - last) * 0.006;
      last = e.clientX;
    };
    const press = (e: PointerEvent) => { down = true; last = e.clientX; move(e); state.burst = 0; };
    const up = () => (down = false);
    addEventListener("pointermove", move); addEventListener("pointerdown", press);
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    return () => {
      ctx.revert(); fx.revert(); gsap.ticker.remove(tick); lenis?.destroy();
      removeEventListener("pointermove", move); removeEventListener("pointerdown", press);
      removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    };
  }, []);
}
