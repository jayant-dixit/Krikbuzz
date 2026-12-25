export default function TeamFlag({ teamName = '', className = 'h-12 w-12' }) {
  const key = teamName.trim().toLowerCase();

  if (key.includes('india')) {
    return (
      <div
        className={`${className} overflow-hidden rounded-full ring-2 ring-white/15 shadow-md`}
        title={teamName}
      >
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-label="India flag">
          <rect width="36" height="12" y="0" fill="#FF9933" />
          <rect width="36" height="12" y="12" fill="#FFFFFF" />
          <rect width="36" height="12" y="24" fill="#138808" />
          <circle cx="18" cy="18" r="4.2" fill="none" stroke="#000080" strokeWidth="1.1" />
          <circle cx="18" cy="18" r="1" fill="#000080" />
        </svg>
      </div>
    );
  }

  if (key.includes('australia')) {
    return (
      <div
        className={`${className} overflow-hidden rounded-full ring-2 ring-white/15 shadow-md`}
        title={teamName}
      >
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-label="Australia flag">
          <rect width="36" height="36" fill="#00008B" />
          {/* Simplified Union Jack canton */}
          <rect width="18" height="18" fill="#012169" />
          <path d="M0,0 L18,18 M18,0 L0,18" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M0,0 L18,18 M18,0 L0,18" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M9,0 V18 M0,9 H18" stroke="#FFFFFF" strokeWidth="4.5" />
          <path d="M9,0 V18 M0,9 H18" stroke="#C8102E" strokeWidth="2.5" />
          {/* Commonwealth Star & Southern Cross */}
          <circle cx="9" cy="26" r="2.3" fill="#FFFFFF" />
          <circle cx="26" cy="9" r="1.4" fill="#FFFFFF" />
          <circle cx="29" cy="16" r="1.4" fill="#FFFFFF" />
          <circle cx="24" cy="20" r="1.4" fill="#FFFFFF" />
          <circle cx="27" cy="27" r="1.6" fill="#FFFFFF" />
          <circle cx="30" cy="22" r="1" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (key.includes('new zealand')) {
    return (
      <div
        className={`${className} overflow-hidden rounded-full ring-2 ring-white/15 shadow-md`}
        title={teamName}
      >
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-label="New Zealand flag">
          <rect width="36" height="36" fill="#00247D" />
          <rect width="18" height="18" fill="#012169" />
          <path d="M0,0 L18,18 M18,0 L0,18" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M0,0 L18,18 M18,0 L0,18" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M9,0 V18 M0,9 H18" stroke="#FFFFFF" strokeWidth="4.5" />
          <path d="M9,0 V18 M0,9 H18" stroke="#C8102E" strokeWidth="2.5" />
          <circle cx="27" cy="10" r="1.7" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
          <circle cx="24" cy="18" r="1.6" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
          <circle cx="30" cy="17" r="1.5" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
          <circle cx="27" cy="26" r="1.8" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
        </svg>
      </div>
    );
  }

  if (key.includes('england')) {
    return (
      <div
        className={`${className} overflow-hidden rounded-full ring-2 ring-white/15 shadow-md`}
        title={teamName}
      >
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-label="England flag">
          <rect width="36" height="36" fill="#FFFFFF" />
          <path d="M18,0 V36 M0,18 H36" stroke="#CE1124" strokeWidth="7" />
        </svg>
      </div>
    );
  }

  if (key.includes('south africa')) {
    return (
      <div
        className={`${className} overflow-hidden rounded-full ring-2 ring-white/15 shadow-md`}
        title={teamName}
      >
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-label="South Africa flag">
          <rect width="36" height="18" y="0" fill="#E03C31" />
          <rect width="36" height="18" y="18" fill="#001489" />
          <path d="M0,4 L16,18 L0,32 Z" fill="#000000" stroke="#FFB81C" strokeWidth="2.5" />
          <path d="M0,0 L16,15 H36 V21 H16 L0,36" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,0 L16,15 H36 V21 H16 L0,36" fill="none" stroke="#007749" strokeWidth="4" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-800 text-xs font-extrabold text-white ring-2 ring-white/15`}
      title={teamName}
    >
      {teamName.slice(0, 3).toUpperCase() || 'TM'}
    </div>
  );
}
