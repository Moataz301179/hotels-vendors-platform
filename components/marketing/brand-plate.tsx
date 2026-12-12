import Image from "next/image";
export const brandPlates = {
  entrance: { src: "/hero-entrance.jpg", width: 720, height: 900, alt: "Hotel entrance lit at night" },
  buffet: { src: "/buffet-line.jpg", width: 736, height: 981, alt: "Breakfast buffet with stone counters and orchids" },
  lobby: { src: "/lobby-marble.jpg", width: 600, height: 670, alt: "Hotel lobby with marble floor and reception desk" },
  solver: { src: "/solver-decision.jpg", width: 736, height: 1104, alt: "Giant chess pieces on a marble floor" },
  poolside: { src: "/poolside.jpg", width: 736, height: 981, alt: "Poolside loungers with striped bolsters and a drinks tray" },
} as const;
export function BrandPlate({ plate, tight = false }: { plate: keyof typeof brandPlates; tight?: boolean }) {
  const image = brandPlates[plate];
  return <figure className={`brand-plate${tight ? " brand-plate-tight" : ""}`}><Image {...image} sizes="(max-width: 720px) 90vw, 480px" /></figure>;
}
