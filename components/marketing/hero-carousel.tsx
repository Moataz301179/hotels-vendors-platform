"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";

import styles from "./hero-carousel.module.css";

const slides = [
  {
    label: "Restaurants & bars",
    title: "Browse and source for service that never pauses.",
    description: "Start with visual product references for food, beverage, table service and commercial kitchen operations.",
    href: "/marketplace?category=Restaurants%20%26%20bars",
    action: "Explore the sourcing area",
    image: "/category-food-beverage.png",
    alt: "Hotel kitchen and dining operations ready for service",
  },
  {
    label: "Housekeeping & guest rooms",
    title: "Make daily turnover easier to control.",
    description: "Find reference products for linen, cleaning consumables, guest amenities and room readiness.",
    href: "/marketplace?category=Housekeeping%20%26%20laundry",
    action: "Explore housekeeping",
    image: "/category-housekeeping.png",
    alt: "Hotel housekeeping room prepared for guest-room turnover",
  },
  {
    label: "Engineering & furniture",
    title: "Keep property systems and spaces ready.",
    description: "Move technical requirements into a controlled sourcing request without turning discovery into a public offer.",
    href: "/marketplace?category=Engineering%20%26%20maintenance",
    action: "Explore engineering",
    image: "/category-engineering-ffe.png",
    alt: "Hotel engineering bench with property maintenance components",
  },
  {
    label: "HOVIN receiving",
    title: "Receive, confirm and keep the evidence attached.",
    description: "HOVIN supports assigned receiving handoffs; people still confirm quantities and condition before a record moves on.",
    href: "/hovin",
    action: "Explore HOVIN",
    image: "/hovin-receiving-field.jpg",
    alt: "Hotel receiving handoff verification on HOVIN",
  },
] as const;

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  const previous = () => setActive((current) => (current + slides.length - 1) % slides.length);
  const next = () => setActive((current) => (current + 1) % slides.length);

  return (
    <section className={styles.carousel} aria-roledescription="carousel" aria-label="HotelsVendors sourcing journeys">
      <div className={styles.imageFrame}>
        <Image key={slide.image} src={slide.image} alt={slide.alt} fill priority={active === 0} sizes="(max-width: 950px) calc(100vw - 48px), 58vw" />
        <p className={styles.imageLabel}><span>{slide.label}</span><b>{String(active + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</b></p>
      </div>
      <div className={styles.content}>
        <h2>{slide.title}</h2>
        <p>{slide.description}</p>
        <Link href={slide.href} className={styles.action}>{slide.action} <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <div className={styles.controls}>
        <div className={styles.tabs} aria-label="Choose a sourcing area">
          {slides.map((item, index) => <button key={item.label} type="button" onClick={() => setActive(index)} aria-label={`Show ${item.label}`} aria-current={index === active ? "true" : undefined}><span>{String(index + 1).padStart(2, "0")}</span>{item.label}</button>)}
        </div>
        <div className={styles.arrows}>
          <button type="button" onClick={previous} aria-label="Previous sourcing area"><ArrowLeft size={18} /></button>
          <button type="button" onClick={next} aria-label="Next sourcing area"><ArrowRight size={18} /></button>
        </div>
      </div>
    </section>
  );
}
