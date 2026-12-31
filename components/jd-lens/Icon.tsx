const paths = {
  search: "M20 20l-4-4 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z M7.5 11l2 2 4-5",
  job: "M3 7h18v13H3z M8 7V4h8v3 M3 11q9 4 18 0 M12 12v3",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M4 21v-1a8 6 0 0 1 16 0v1",
  shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8.5 11l2.5 2.5 5-5",
  book: "M12 6C10 4 5 4 2 5v14q6-2 10 0 4-2 10 0V5c-3-1-8-1-10 1v13",
  file: "M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6 M9 16h6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  print: "M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z M17 11h1",
  up: "M5 12l7-7 7 7M12 6v14",
  undo: "M9 5 3 11l6 6M3 11h11q7 0 7 8",
  copy: "M8 8h12v13H8z M15 5V3H3v13h2",
};

export default function Icon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
