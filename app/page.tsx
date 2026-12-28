"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring } from "framer-motion";
import Studio from "@/components/Studio";
import { useMotion } from "@/lib/useMotion";

const Scene = dynamic(() => import("@/components/Scene"), { ssr: false });

// The 3D background is decoration, so a browser without WebGL still gets the rest of the page.
class SceneGuard extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function Magnetic({ href, children }: { href: string; children: React.ReactNode }) {
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 180, damping: 14 }), sy = useSpring(y, { stiffness: 180, damping: 14 });
  return (
    <motion.a href={href} style={{ x: sx, y: sy }} className="inline-block rounded-full bg-[#c8ff2e] px-7 py-4 font-semibold text-black"
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.3); y.set((e.clientY - r.top - r.height / 2) * 0.4); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>{children}</motion.a>
  );
}

const story = [
  ["One customer. Four records.", "A typo here, an old address there. Your reports count the same buyer again and again."],
  ["Duplicates flow into one.", "MergeSafe compares names, addresses and identifiers, then joins the records that belong together."],
  ["Look alike is not the same.", "Two suppliers can share a name and a city. The membrane holds: conflicting evidence blocks the merge."],
  ["Every merge can be undone.", "Source records stay intact, so a reviewer can split a cluster and see why it was joined."],
];

// Example records that float beside each chapter.
const chips = [
  ["Asha Rao, Hyderabad", "Asha Roa, Hyderabad", "A. Rao, 98765 00001"],
  ["name 94% alike", "email matches", "tax ID matches"],
  ["Tax ID T100", "Tax ID T555", "merge blocked"],
  ["cluster split", "source kept", "undo ready"],
];

export default function Page() {
  useMotion();
  const { scrollYProgress } = useScroll();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 1400); return () => clearTimeout(t); }, []);
  return (
    <main>
      <AnimatePresence>
        {loading && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black" exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
            <motion.img src="/logo.svg" alt="Loading MergeSafe" className="w-24"
              initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.5, duration: 1.1 }} />
          </motion.div>
        )}
      </AnimatePresence>
      <SceneGuard><Scene /></SceneGuard>
      <motion.div className="fixed inset-x-0 top-0 z-20 h-1 origin-left bg-[#c8ff2e]" style={{ scaleX: scrollYProgress }} />
      <a href="#studio" className="fixed right-6 top-6 z-10 rounded-full border border-white/30 bg-black/60 px-5 py-2">Try the matcher</a>
      <header className="fixed left-6 top-6 z-10 flex items-center gap-3 text-lg font-bold">
        <img src="/logo.svg" alt="" className="w-9" />MergeSafe
      </header>
      <section data-side="1" className="relative flex min-h-svh flex-col justify-end p-6 md:p-16">
        <h1 className="max-w-4xl text-5xl md:text-8xl">
          {"Merge the copies. Keep the originals apart.".split(" ").map((w, i) => (
            <motion.span key={i} className="mr-[.25em] inline-block" initial={{ opacity: 0, y: 80, rotateX: -90 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 1.4 + i * 0.1, type: "spring" }}>{w}</motion.span>
          ))}
        </h1>
        <p className="line mt-6 max-w-md text-neutral-300">Entity resolution for customers, suppliers and products. Move to push the metal, drag to turn it, click to ripple it.</p>
      </section>
      {story.map(([title, text], i) => (
        <section key={title} data-side={i % 2 ? -1 : 1} className={`relative flex min-h-[140svh] items-center overflow-x-clip p-6 md:p-16 ${i % 2 ? "justify-end" : ""}`}>
          <p aria-hidden className="marquee pointer-events-none absolute left-0 top-[6%] whitespace-nowrap text-[14vw] font-bold text-transparent opacity-30 [-webkit-text-stroke:1px_#8d97a5]">
            match, merge, verify, protect, match, merge, verify
          </p>
          <div aria-hidden className={`pointer-events-none absolute top-1/4 hidden flex-col gap-24 md:flex ${i % 2 ? "left-[8%]" : "right-[8%]"}`} style={{ perspective: 800 }}>
            {chips[i].map((c, j) => (
              <span key={c} className={`chip rounded-2xl border border-white/30 bg-black/50 px-6 py-4 text-lg backdrop-blur ${j % 2 ? "-translate-x-24" : ""}`}>{c}</span>
            ))}
          </div>
          <div className="max-w-md self-center">
            <h2 className="line text-4xl md:text-6xl">{title}</h2>
            <p className="line mt-5 text-lg text-neutral-300">{text}</p>
          </div>
        </section>
      ))}
      <Studio />
      <section id="end" data-side="0" data-lift="0.9" className="flex min-h-svh flex-col items-center justify-end gap-8 p-6 pb-24 text-center">
        <h2 className="line text-4xl md:text-7xl">Count each one once.</h2>
        <Magnetic href="#top">Replay the merge</Magnetic>
      </section>
    </main>
  );
}
