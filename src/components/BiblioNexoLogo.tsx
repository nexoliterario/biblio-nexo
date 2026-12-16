interface BiblioNexoLogoProps {
  inverted?: boolean;
  showSubline?: boolean;
}

/**
 * Custom BiblioNexo brand lockup combining "Biblio" with the signature Nexo Editorial
 * geometric wordmark (featuring the split Nexo Purple #901D78 right-pointing chevron X).
 */
export function BiblioNexoLogo({
  inverted = false,
  showSubline = true,
}: BiblioNexoLogoProps) {
  const ink = inverted ? '#FFFFFF' : '#0D0D0F';
  const purple = '#901D78';
  const muted = inverted ? 'rgba(255,255,255,0.72)' : '#5A5A66';

  return (
    <div className="flex flex-col leading-none select-none">
      <div className="flex items-center">
        <span
          className="font-display font-bold tracking-[-0.04em] text-[24px] sm:text-[27px] leading-none"
          style={{ color: ink }}
        >
          Biblio
        </span>

        {/* Signature NEXO wordmark with geometric split-chevron X */}
        <svg
          viewBox="0 0 118 30"
          className="h-[22px] sm:h-[25px] w-auto ml-[1px]"
          aria-label="Nexo"
          role="img"
        >
          {/* N */}
          <path
            d="M2 27V3H8.2L20 18.4V3H25.8V27H20L7.8 11.1V27H2Z"
            fill={ink}
          />
          {/* E */}
          <path
            d="M32 27V3H51.5V8.2H38V12.4H49.6V17.4H38V21.8H52V27H32Z"
            fill={ink}
          />
          {/* X — Left half: signature Nexo Purple chevron (>) */}
          <path
            d="M56 3H63.4L72.6 15L63.4 27H56L65.2 15L56 3Z"
            fill={purple}
          />
          {/* X — Right half: crisp dark angled chevron (<) separated by diagonal gap */}
          <path
            d="M84.4 3H77L70.8 11.2L74.5 15L70.8 18.8L77 27H84.4L75.2 15L84.4 3Z"
            fill={ink}
          />
          {/* O */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M102.5 2.6C94.7 2.6 88.8 7.9 88.8 15C88.8 22.1 94.7 27.4 102.5 27.4C110.3 27.4 116.2 22.1 116.2 15C116.2 7.9 110.3 2.6 102.5 2.6ZM102.5 8C98 8 94.9 11 94.9 15C94.9 19 98 22 102.5 22C107 22 110.1 19 110.1 15C110.1 11 107 8 102.5 8Z"
            fill={ink}
          />
        </svg>
      </div>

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
