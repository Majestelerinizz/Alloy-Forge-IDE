import React, { useEffect, useRef, useState } from 'react';

export function TactileCard({
  children,
  className = '',
  glowColor = 'rgba(255, 84, 46, 0.14)',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, hover: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5,
      ry: (px - 0.5) * 5,
      mx: px * 100,
      my: py * 100,
      hover: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, hover: false });
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transitionDelay: `${delayMs}ms`,
        transform: tilt.hover
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
          : undefined,
      }}
      className={`relative overflow-hidden transition-all duration-300 ease-out ${
        visible ? 'reveal-visible' : 'reveal-hidden'
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.hover ? 1 : 0,
          background: `radial-gradient(360px circle at ${tilt.mx}% ${tilt.my}%, ${glowColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
