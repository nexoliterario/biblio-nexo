interface BiblioNexoLogoProps {
  inverted?: boolean;
  showSubline?: boolean;
}

/**
 * Official BiblioNEXO brand lockup using the real transparent PNG logo.
 */
export function BiblioNexoLogo({
  inverted = false,
  showSubline = true,
}: BiblioNexoLogoProps) {
  const muted = inverted ? 'rgba(255,255,255,0.72)' : '#5A5A66';
  const logoSrc = `${import.meta.env.BASE_URL}biblionexo-logo.png`;

  return (
    <div className="flex flex-col leading-none select-none">
      <img
        src={logoSrc}
        alt="BiblioNEXO"
        draggable={false}
        className={`h-[26px] sm:h-[32px] w-auto object-contain object-left ${
          inverted ? 'brightness-0 invert' : ''
        }`}
      />

      {showSubline && (
        <span
          className="font-mono-nexo text-[9px] uppercase tracking-[0.22em] mt-[3px]"
          style={{ color: muted }}
        >
          BIBLIOTECA 3D · NEXO EDITORIAL
        </span>
      )}
    </div>
  );
}
