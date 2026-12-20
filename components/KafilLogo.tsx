export default function KafilLogo({ size = 48 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="relative grid shrink-0 place-items-center">
      <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full text-kafil-green" fill="currentColor">
        <path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z" />
      </svg>
      <span className="relative font-bold text-kafil-gold" style={{ fontSize: size * 0.45 }}>ك</span>
    </div>
  );
}
