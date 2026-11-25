import type { SVGProps } from "react";

type MarkProps = SVGProps<SVGSVGElement> & { size?: number };

const paths = {
  arrow: "M3 9h12m-4-4 4 4-4 4",
  external: "M4 14 14 4M6 4h8v8",
  document: "M4 2.5h7l3 3V15.5H4zM10.5 2.5V6H14M6.5 9h5M6.5 12h5",
  menu: "M3 5h12M3 9h8M3 13h12",
  close: "m4 4 10 10M14 4 4 14",
  sun: "M6 6h6v6H6zM9 1v2M9 15v2M1 9h2M15 9h2",
  moon: "M13.5 3.5A6.5 6.5 0 1 0 14.5 13 7 7 0 0 1 13.5 3.5Z",
  language: "M2 3h7M5.5 1v2M3.5 5l4 6M8 3c0 4-2 6-5.5 8M10 16l3-8 3 8M11 13h4",
  search: "M12 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1 4 5 5",
  filters: "M2 4h14M2 9h14M2 14h14M6 2v4M12 7v4M7 12v4",
  dining: "M3 2v5h4V2M5 2v14M13 2v14M13 2c-3 3-3 6 0 7",
  linen: "M3 3h12v12H3zM3 7h12M7 7v8M10 10h3M10 12h3",
  room: "M2 15V6M16 15V9H2M5 6h4v3M9 9V5h7v4M2 12h14",
  engineering: "M3 3h5v5H3zM10 10h5v5h-5zM10 5h5M13 3v4M3 13h5",
  furniture: "M4 3h10v7H4zM2 8v5h14V8M4 13v3M14 13v3",
  technology: "M4 4h10v10H4zM7 7h4v4H7zM6 1v3M12 1v3M6 14v3M12 14v3M1 6h3M14 6h3M1 12h3M14 12h3",
  service: "M3 12a6 6 0 0 1 12 0M2 12h14M2 15h14M9 3v3M7 3h4",
} as const;

export function EditorialMark({ kind, size = 16, ...props }: MarkProps & { kind: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" {...props} width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="square" strokeLinejoin="miter">
      <path d={paths[kind]} />
    </svg>
  );
}

export const ArrowRight = (props: MarkProps) => <EditorialMark {...props} kind="arrow" />;
export const ArrowUpRight = (props: MarkProps) => <EditorialMark {...props} kind="external" />;
export const FileText = (props: MarkProps) => <EditorialMark {...props} kind="document" />;
export const Menu = (props: MarkProps) => <EditorialMark {...props} kind="menu" />;
export const X = (props: MarkProps) => <EditorialMark {...props} kind="close" />;
export const Sun = (props: MarkProps) => <EditorialMark {...props} kind="sun" />;
export const Moon = (props: MarkProps) => <EditorialMark {...props} kind="moon" />;
export const Globe2 = (props: MarkProps) => <EditorialMark {...props} kind="language" />;
export const Search = (props: MarkProps) => <EditorialMark {...props} kind="search" />;
export const SlidersHorizontal = (props: MarkProps) => <EditorialMark {...props} kind="filters" />;
