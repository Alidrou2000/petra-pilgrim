import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import heroImg from "@/assets/petra-hero.jpg";
import siqImg from "@/assets/petra-siq.jpg";
import monasteryImg from "@/assets/petra-monastery.jpg";
import nightImg from "@/assets/petra-night.jpg";
import tombsImg from "@/assets/petra-tombs.jpg";
import { TripPlannerChat } from "@/components/TripPlannerChat";
import { Tilt3D } from "@/components/Tilt3D";




export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visit Petra, Jordan — Best Places for Tourists" },
      {
        name: "description",
        content:
          "A traveller's guide to Petra, Jordan: the Siq, the Treasury, the Monastery, Petra by Night, plus tickets, best season and practical tips.",
      },
      { property: "og:title", content: "Visit Petra, Jordan — Best Places for Tourists" },
      {
        property: "og:description",
        content:
          "The must-see sites in Petra and how to plan your visit: routes, tickets, timings and local tips.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Karla:wght@400;500;600&display=swap",
      },
    ],
  }),
  component: Index,
});

const places = [
  {
    name: "The Siq",
    img: siqImg,
    time: "20–30 min walk",
    text: "A 1.2 km natural canyon with walls up to 180 m high. It is the dramatic entrance to the city — go early, before the crowds, and look for the ancient water channels carved along the walls.",
  },
  {
    name: "Al-Khazneh (The Treasury)",
    img: heroImg,
    time: "Best 8–10 AM",
    text: "Petra's most famous facade, 40 m tall, carved into rose sandstone by the Nabataeans. Morning light hits it best. Climb to the viewpoint above for the classic photo from the top.",
  },
  {
    name: "Ad-Deir (The Monastery)",
    img: monasteryImg,
    time: "800+ steps",
    text: "Bigger than the Treasury and far quieter. The climb takes about 45 minutes, but the tea shop at the top and the view over Wadi Araba make it the highlight for most visitors.",
  },
  {
    name: "The Royal Tombs & Colonnaded Street",
    img: tombsImg,
    time: "1–2 hours",
    text: "The Urn, Silk, Corinthian and Palace tombs line the eastern cliff, glowing gold in the late afternoon. Continue along the Roman street to the Great Temple.",
  },
  {
    name: "Petra by Night",
    img: nightImg,
    time: "Mon, Wed, Thu • 8:30 PM",
    text: "The Siq and Treasury lit by 1,500 candles, with Bedouin music and mint tea. A separate ticket is required — book on the day at the visitor centre.",
  },
];

const tips = [
  { t: "Best season", d: "March–May and September–November. Summer midday heat can pass 38°C." },
  { t: "Tickets", d: "1-day pass 50 JOD; cheaper per day with 2–3 day passes. Free with the Jordan Pass." },
  { t: "Getting there", d: "About 3 hours from Amman and 2 hours from Aqaba by car or JETT bus to Wadi Musa." },
  { t: "What to bring", d: "Walking shoes, 2+ litres of water, hat, sunscreen and cash for tea stops." },
  { t: "How long", d: "Two full days lets you see the main trail plus the Monastery and Little Petra." },
  { t: "Respect", d: "Support local Bedouin sellers, don't climb on carved facades, and agree prices before any donkey ride." },
];

function useScrollY() {
  const [y, setY] = useState(0);
  useEffect(() => {
    const onScroll = () => setY(window.scrollY);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return y;
}

function Index() {
  const scrollY = useScrollY();

  return (
    <div className="min-h-screen bg-sand">
      <header
        className="relative flex min-h-[88vh] items-end overflow-hidden"
        style={{ perspective: "1000px", perspectiveOrigin: "50% 30%" }}
      >
        <img
          src={heroImg}
          alt="The Treasury at Petra seen through the Siq canyon"
          width={1920}
          height={1088}
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            transform: `translate3d(0, ${scrollY * 0.25}px, -220px) scale(1.32)`,
            willChange: "transform",
          }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/35 to-transparent"
          style={{ transform: `translate3d(0, ${scrollY * 0.1}px, -60px) scale(1.1)` }}
        />
        <div
          className="relative mx-auto w-full max-w-5xl px-6 pb-16"
          style={{
            transform: `translate3d(0, ${scrollY * -0.06}px, 80px)`,
            opacity: Math.max(0, 1 - scrollY / 620),
            willChange: "transform, opacity",
          }}
        >
          <p className="text-sm uppercase tracking-[0.35em] text-background/80">
            Jordan · UNESCO World Heritage
          </p>
          <h1
            className="mt-4 font-display text-5xl leading-[1.05] text-background sm:text-7xl"
            style={{ textShadow: "0 18px 40px rgba(0,0,0,0.45)" }}
          >
            Petra, the rose-red city
            <br />
            half as old as time
          </h1>
          <p className="mt-6 max-w-xl text-lg text-background/85">
            A traveller's guide to the places worth your time inside Jordan's
            greatest ancient site — and how to plan the walk.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#places"
              className="inline-flex rounded-full bg-accent px-7 py-3 font-medium text-accent-foreground shadow-sand transition-transform hover:-translate-y-1 hover:scale-105"
            >
              See the best places
            </a>
            <Link
              to="/videos"
              className="inline-flex rounded-full border border-background/60 px-7 py-3 font-medium text-background transition-transform hover:-translate-y-1 hover:scale-105"
            >
              Petra Video Studio
            </Link>
          </div>
        </div>
      </header>


      <main>
        <section id="places" className="mx-auto max-w-5xl px-6 py-20">
          <h2 className="text-4xl text-foreground sm:text-5xl">Places you should not miss</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            The main trail runs about 8 km from the gate to the Monastery. These
            are the stops that make the walk unforgettable.
          </p>

          <div className="mt-12 space-y-14">
            {places.map((p, i) => (
              <article
                key={p.name}
                className={`grid items-center gap-8 md:grid-cols-2 ${
                  i % 2 ? "md:[&>div:first-child]:order-2" : ""
                }`}
              >

                <Tilt3D className="h-full">
                  <figure className="overflow-hidden rounded-2xl shadow-sand">
                    <img
                      src={p.img}
                      alt={p.name}
                      loading="lazy"
                      width={1024}
                      height={768}
                      className="h-72 w-full object-cover"
                      style={{ transform: "translateZ(40px) scale(1.06)" }}
                    />
                  </figure>
                </Tilt3D>

                <div>
                  <span className="text-xs uppercase tracking-[0.2em] text-primary">
                    {p.time}
                  </span>
                  <h3 className="mt-2 text-3xl text-foreground">{p.name}</h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{p.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <TripPlannerChat />

        <section className="border-y border-border bg-card">

          <div className="mx-auto max-w-5xl px-6 py-20">
            <h2 className="text-4xl text-foreground">Know before you go</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tips.map((tip) => (
                <Tilt3D key={tip.t} intensity={12} lift={14} className="h-full">
                  <div className="h-full rounded-xl border border-border bg-background p-6 shadow-sand">
                    <h3 className="text-xl text-foreground" style={{ transform: "translateZ(30px)" }}>
                      {tip.t}
                    </h3>
                    <p
                      className="mt-2 text-sm leading-relaxed text-muted-foreground"
                      style={{ transform: "translateZ(16px)" }}
                    >
                      {tip.d}
                    </p>
                  </div>
                </Tilt3D>
              ))}

            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-6 py-20 text-center">
          <h2 className="text-4xl text-foreground">A simple two-day plan</h2>
          <ol className="mt-8 space-y-4 text-left text-muted-foreground">
            <li className="rounded-xl bg-secondary p-5">
              <strong className="text-secondary-foreground">Day 1 —</strong> Enter at
              6:30 AM, walk the Siq to the Treasury, the Street of Facades, the
              Royal Tombs and the Colonnaded Street. Return for Petra by Night.
            </li>
            <li className="rounded-xl bg-secondary p-5">
              <strong className="text-secondary-foreground">Day 2 —</strong> Climb to
              the Monastery early, rest at the viewpoints, then take the High
              Place of Sacrifice trail down at sunset. Add Little Petra if you
              still have energy.
            </li>
          </ol>
        </section>
      </main>

      <footer className="border-t border-border py-10 text-center text-sm text-muted-foreground">
        Petra · Wadi Musa, Jordan — open daily 6 AM to 6 PM (winter to 4 PM)
      </footer>
    </div>
  );
}
