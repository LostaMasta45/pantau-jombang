'use client';

import {useId, useState} from 'react';
import {MotionConfig, m} from 'motion/react';

export function RinginConstructionMotion({
  className,
  size = 'desktop',
}: {
  className?: string;
  size?: 'desktop' | 'mobile';
}) {
  const [burstKey, setBurstKey] = useState(0);
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `rc-${uid}-${name}`;

  return (
    <MotionConfig reducedMotion="never">
      <m.button
        type="button"
        onClick={() => setBurstKey(prev => prev + 1)}
        whileTap={{scale: 0.985}}
        transition={{type: 'spring', stiffness: 420, damping: 32}}
        className={`rc-motion-stage is-${size} ${className ?? ''}`}
        aria-label="Animasi pembangunan Menara Ringin Contong Jombang, ketuk untuk efek percikan"
      >
        <svg
          viewBox="0 0 360 276"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="rc-motion-svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id('sky')} x1="180" y1="0" x2="180" y2="276" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ECF5F0" />
              <stop offset="58%" stopColor="#FAF5EB" />
              <stop offset="100%" stopColor="#F1E7D8" />
            </linearGradient>
            <radialGradient id={id('sun')} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F6D78F" stopOpacity="0.65" />
              <stop offset="60%" stopColor="#E9C474" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#E9C474" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={id('green')} x1="115" y1="44" x2="215" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14864D" />
              <stop offset="55%" stopColor="#0E6F3E" />
              <stop offset="100%" stopColor="#0A5430" />
            </linearGradient>
            <linearGradient id={id('red')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#EA3B37" />
              <stop offset="65%" stopColor="#D32828" />
              <stop offset="100%" stopColor="#A91D1F" />
            </linearGradient>
            <linearGradient id={id('blue')} x1="148" y1="108" x2="186" y2="215" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#85CDE8" />
              <stop offset="100%" stopColor="#5FAFD0" />
            </linearGradient>
            <linearGradient id={id('stone')} x1="110" y1="212" x2="220" y2="256" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#465159" />
              <stop offset="100%" stopColor="#2F373E" />
            </linearGradient>
            <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ECC05A" />
              <stop offset="100%" stopColor="#C48F29" />
            </linearGradient>
            <clipPath id={id('scene-clip')}>
              <rect x="0" y="0" width="360" height="276" rx="18" />
            </clipPath>
            <clipPath id={id('cable-clip')}>
              <rect x="0" y="43" width="360" height="205" />
            </clipPath>
          </defs>

          <g clipPath={`url(#${id('scene-clip')})`}>
            {/* Warm Heritage Sky */}
            <rect x="0" y="0" width="360" height="276" fill={`url(#${id('sky')})`} />
            <m.circle
              cx="88"
              cy="62"
              r="66"
              fill={`url(#${id('sun')})`}
              animate={{scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85]}}
              transition={{duration: 6, repeat: Infinity, ease: 'easeInOut'}}
              style={{transformOrigin: '88px 62px'}}
            />

            {/* Smoothly Drifting Clouds */}
            <m.g
              opacity="0.86"
              animate={{x: [-10, 28, -10]}}
              transition={{duration: 18, repeat: Infinity, ease: 'easeInOut'}}
            >
              <path
                d="M36 58H74C79 58 83 54 83 49C83 44.5 79.6 40.8 75.2 40.2C73.6 34.8 68.6 31 62.6 31C56.2 31 50.8 35.6 49.8 41.8C48.8 41.4 47.7 41.2 46.5 41.2C41.8 41.2 38 45 38 49.7C38 50.2 38 50.6 38.1 51C34.7 51.6 32.5 54.5 33.1 57.2C33.4 57.7 34.6 58 36 58Z"
                fill="#FFFFFF"
              />
            </m.g>
            <m.g
              opacity="0.74"
              animate={{x: [14, -26, 14]}}
              transition={{duration: 22, repeat: Infinity, ease: 'easeInOut'}}
            >
              <path
                d="M244 46H290C294.4 46 298 42.6 298 38.4C298 34.4 294.9 31.1 290.9 30.8C289.2 25.8 284.4 22.2 278.7 22.2C273 22.2 268.2 25.9 266.6 31C265.7 30.8 264.8 30.7 263.8 30.7C259.6 30.7 256.2 34.1 256.2 38.3C256.2 38.8 256.3 39.3 256.4 39.8C252.5 40.3 250 43.2 250.8 45.4C251.2 45.8 252.5 46 254 46Z"
                fill="#FFFFFF"
              />
            </m.g>

            {/* Smoothly Counter-Rotating Precision Gears in Background */}
            <m.g
              opacity="0.24"
              animate={{rotate: 360}}
              transition={{duration: 18, repeat: Infinity, ease: 'linear'}}
              style={{transformOrigin: '86px 142px'}}
            >
              <circle cx="86" cy="142" r="24" stroke="#145F4C" strokeWidth="5" strokeDasharray="6 5" />
              <circle cx="86" cy="142" r="11" stroke="#145F4C" strokeWidth="2.5" />
            </m.g>
            <m.g
              opacity="0.28"
              animate={{rotate: -360}}
              transition={{duration: 11, repeat: Infinity, ease: 'linear'}}
              style={{transformOrigin: '116px 175px'}}
            >
              <circle cx="116" cy="175" r="14" stroke="#BD9553" strokeWidth="4" strokeDasharray="4.5 4" />
              <circle cx="116" cy="175" r="5.5" stroke="#BD9553" strokeWidth="2" />
            </m.g>

            {/* Swaying Banyan Tree ("Ringin") */}
            <m.g
              animate={{rotate: [-2.2, 2.2, -2.2]}}
              transition={{duration: 5.2, repeat: Infinity, ease: 'easeInOut'}}
              style={{transformOrigin: '48px 250px'}}
            >
              <path d="M44 252V208C44 202 48 198 52 195" stroke="#6E523F" strokeWidth="7" strokeLinecap="round" />
              <path d="M46 218C38 212 34 206 32 200" stroke="#6E523F" strokeWidth="4" strokeLinecap="round" />
              <path d="M29 196V224M37 198V228M56 196V222" stroke="#7A5E4B" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="46" cy="184" r="24" fill="#1C6E52" />
              <circle cx="28" cy="192" r="17" fill="#145F4C" />
              <circle cx="64" cy="193" r="16" fill="#237D5D" />
              <circle cx="46" cy="172" r="15" fill="#2B8D6A" />
            </m.g>

            {/* Ground Plaza */}
            <rect x="0" y="248" width="360" height="28" fill="#E6DAC9" />
            <line x1="0" y1="248" x2="360" y2="248" stroke="#CBB9A1" strokeWidth="1.5" />
            <ellipse cx="164" cy="252" rx="74" ry="7" fill="#1D2E29" fillOpacity="0.14" />

            {/* ===============================================================
                ICONIC RINGIN CONTONG JOMBANG
               =============================================================== */}
            <g>
              {/* Dark Stone Octagonal Base */}
              <path d="M108 250L114 233H214L220 250H108Z" fill={`url(#${id('stone')})`} />
              <path d="M118 233L122 214H206L210 233H118Z" fill="#3D474F" />
              <path
                d="M114 241H214M121 223H207M136 233V250M192 233V250M142 214V233M186 214V233"
                stroke="#FFFFFF"
                strokeOpacity="0.16"
                strokeWidth="1"
              />
              <rect x="112" y="231" width="104" height="3" rx="1" fill="#F4F6F5" />
              <path d="M126 214L134 208H194L202 214H126Z" fill="#EDF1EF" />
              <path d="M138 208L142 204H186L190 208H138Z" fill="#DCE3E0" />

              {/* Lower White Arched Door & 3 Dark Arched Windows */}
              <path d="M156 250V239C156 234.6 159.6 231.5 164 231.5C168.4 231.5 172 234.6 172 239V250H156Z" fill="#F2F4F3" />
              <line x1="164" y1="232" x2="164" y2="250" stroke="#BFC8C4" strokeWidth="1" />
              <path d="M130 229V222C130 219.8 131.8 218 134 218C136.2 218 138 219.8 138 222V229H130Z" fill="#182026" />
              <path d="M160 229V222C160 219.8 161.8 218 164 218C166.2 218 168 219.8 168 222V229H160Z" fill="#182026" />
              <path d="M190 229V222C190 219.8 191.8 218 194 218C196.2 218 198 219.8 198 222V229H190Z" fill="#182026" />

              {/* Sky-Blue Central Core Shaft */}
              <rect x="148" y="108" width="32" height="98" fill={`url(#${id('blue')})`} />
              <rect x="158" y="178" width="12" height="24" rx="1" fill="#F6F8F7" stroke="#CBE3ED" strokeWidth="1" />
              <rect x="160" y="148" width="8" height="20" rx="1" fill="#F3F7F5" />
              <rect x="160" y="118" width="8" height="18" rx="1" fill="#F3F7F5" />

              {/* Back Red Pillars */}
              <rect x="131" y="108" width="7" height="102" fill="#9E1A1C" />
              <rect x="190" y="108" width="7" height="102" fill="#9E1A1C" />

              {/* White Horizontal Ring Beams */}
              <rect x="123" y="135" width="82" height="5.5" rx="1.5" fill="#F4F6F5" />
              <rect x="123" y="145" width="82" height="4.5" rx="1.5" fill="#E3E8E6" />
              <rect x="123" y="173" width="82" height="5" rx="1.5" fill="#F4F6F5" />

              {/* Front Vibrant Red Structural Pillars */}
              <rect x="120" y="106" width="10" height="106" rx="1.5" fill={`url(#${id('red')})`} />
              <rect x="140" y="106" width="10" height="106" rx="1.5" fill={`url(#${id('red')})`} />
              <rect x="178" y="106" width="10" height="106" rx="1.5" fill={`url(#${id('red')})`} />
              <rect x="198" y="106" width="10" height="106" rx="1.5" fill={`url(#${id('red')})`} />
              <rect x="118" y="192" width="14" height="21" rx="1.5" fill="#C92224" />
              <rect x="196" y="192" width="14" height="21" rx="1.5" fill="#C92224" />

              {/* Upper Emerald Green Ribbed Drum Tank */}
              <path d="M114 66H214V104C214 108.5 192 112 164 112C136 112 114 108.5 114 104V66Z" fill={`url(#${id('green')})`} />
              <g stroke="#083D22" strokeOpacity="0.42" strokeWidth="1.2">
                <line x1="116" y1="73" x2="212" y2="73" />
                <line x1="116" y1="79" x2="212" y2="79" />
                <line x1="116" y1="85" x2="212" y2="85" />
                <line x1="116" y1="91" x2="212" y2="91" />
                <line x1="116" y1="97" x2="212" y2="97" />
                <line x1="118" y1="103" x2="210" y2="103" />
              </g>

              {/* Overhanging Green Octagonal Crown Roof */}
              <path d="M104 64L122 53H206L224 64L214 70H114L104 64Z" fill="#13844B" />
              <path d="M104 64L114 70H214L224 64" stroke="#0B5330" strokeWidth="1.5" />

              {/* White Bottom Tank Ring */}
              <path d="M114 102C114 107 136 111 164 111C192 111 214 107 214 102V107C214 112 192 116 164 116C136 116 114 112 114 107V102Z" fill="#F2F5F4" />

              {/* Signature White Vertical Corbel Ribs */}
              <g fill="#F6F8F7" stroke="#D1DBD6" strokeWidth="0.7">
                <path d="M112 63L118 57H123L119 65V108H113V65L112 63Z" />
                <path d="M132 56H138V110H132V56Z" />
                <path d="M161 54H167V112H161V54Z" />
                <path d="M190 56H196V110H190V56Z" />
                <path d="M216 63L210 57H205L209 65V108H215V65L216 63Z" />
              </g>

              {/* Smooth Upward Sheen Sweep */}
              <m.rect
                x="114"
                y="56"
                width="100"
                height="14"
                rx="7"
                fill="#FFFFFF"
                animate={{y: [152, -4], opacity: [0, 0.26, 0.22, 0]}}
                transition={{duration: 4.4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6}}
              />
            </g>

            {/* ===============================================================
                LEFT SCAFFOLDING & SMOOTH CONSTRUCTION HOIST LIFT
               =============================================================== */}
            <g>
              <line x1="94" y1="104" x2="94" y2="248" stroke="#7A8A83" strokeWidth="2" />
              <line x1="108" y1="104" x2="108" y2="248" stroke="#7A8A83" strokeWidth="2" />
              <path
                d="M94 124H108M94 154H108M94 184H108M94 214H108M94 124L108 154M108 154L94 184M94 184L108 214"
                stroke="#97A7A0"
                strokeWidth="1.2"
              />
              {/* Gliding Hoist Platform with Crate & Mini Safety Helmet */}
              <m.g
                animate={{y: [38, -28, 38]}}
                transition={{duration: 4.8, repeat: Infinity, ease: 'easeInOut'}}
              >
                <rect x="88" y="160" width="26" height="5" rx="2" fill="#BD9553" />
                <rect x="91" y="148" width="13" height="12" rx="2.5" fill="#145F4C" />
                <rect x="93.5" y="151" width="8" height="3.5" rx="1" fill="#86C8A4" />
                {/* Mini safety helmet worker indicator */}
                <circle cx="108.5" cy="153" r="3.2" fill="#F2C89B" />
                <path d="M104.8 152.2C104.8 149.8 106.5 148.4 108.5 148.4C110.5 148.4 112.2 149.8 112.2 152.2H104.8Z" fill="#E8B84E" />
                <rect x="106" y="156" width="5" height="4" rx="1" fill="#145F4C" />
              </m.g>
            </g>

            {/* ===============================================================
                RIGHT TOWER CRANE — SEAMLESS CABLE & PENDULUM MODULE MOTION
               =============================================================== */}
            <g>
              {/* Concrete Base */}
              <rect x="276" y="238" width="32" height="12" rx="2" fill="#6F7A77" />
              {/* Lattice Mast */}
              <rect x="285" y="34" width="14" height="205" fill="none" stroke={`url(#${id('gold')})`} strokeWidth="2.5" />
              <path
                d="M285 52L299 68M299 68L285 84M285 84L299 100M299 100L285 116M285 116L299 132M299 132L285 148M285 148L299 164M299 164L285 180M285 180L299 196M299 196L285 212M285 212L299 228"
                stroke="#C9942E"
                strokeWidth="1.6"
              />
              {/* Apex & Cables */}
              <path d="M285 34L292 16L299 34" stroke="#C9942E" strokeWidth="2.2" fill="none" />
              <line x1="292" y1="16" x2="150" y2="34" stroke="#9A7A3A" strokeWidth="1.2" />
              <line x1="292" y1="16" x2="334" y2="34" stroke="#9A7A3A" strokeWidth="1.2" />

              {/* Horizontal Jib Boom */}
              <rect x="134" y="32" width="206" height="8" rx="2" fill={`url(#${id('gold')})`} />
              <path
                d="M148 32L156 40M164 32L172 40M180 32L188 40M196 32L204 40M212 32L220 40M228 32L236 40M244 32L252 40M260 32L268 40"
                stroke="#8B6216"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <rect x="322" y="36" width="18" height="11" rx="2" fill="#465159" />
              <rect x="275" y="40" width="14" height="12" rx="2.5" fill="#145F4C" />
              <rect x="277" y="42" width="6" height="5" rx="1" fill="#BCE0CB" />

              {/* Gliding Trolley + Seamless Extending Steel Cable + Swaying CCTV Module */}
              <m.g
                animate={{x: [48, -29, -29, 48]}}
                transition={{
                  duration: 6.4,
                  times: [0, 0.38, 0.64, 1],
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                {/* Trolley Carriage on Jib */}
                <rect x="184" y="39" width="18" height="5" rx="2" fill="#2F3B37" />

                {/* Clipped below y=43 so steel cable pays out & reels in with ZERO gap */}
                <g clipPath={`url(#${id('cable-clip')})`}>
                  <m.g
                    animate={{y: [-16, -16, 12, -16, -16]}}
                    transition={{
                      duration: 6.4,
                      times: [0, 0.34, 0.52, 0.7, 1],
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    {/* Extended upper cable stays attached to trolley at y=43 */}
                    <line x1="193" y1="14" x2="193" y2="66" stroke="#4D5B56" strokeWidth="1.6" />
                    {/* Hook + Gently Swinging Emerald CCTV Crown Module */}
                    <m.g
                      animate={{rotate: [-3.5, 4, 0, -2, -3.5]}}
                      transition={{
                        duration: 6.4,
                        times: [0, 0.32, 0.52, 0.78, 1],
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      style={{transformOrigin: '193px 66px'}}
                    >
                      <path d="M189.5 66H196.5L193 71.5Z" fill="#C48F29" />
                      <rect
                        x="180"
                        y="71.5"
                        width="26"
                        height="13"
                        rx="4.5"
                        fill="#145F4C"
                        stroke="#FFFFFF"
                        strokeWidth="1.4"
                      />
                      <circle cx="193" cy="78" r="3.2" fill="#86C8A4" />
                    </m.g>
                  </m.g>
                </g>
              </m.g>
            </g>

            {/* Twinkling Construction Sparkles around Ringin Contong Crown */}
            <m.g
              animate={{scale: [0.5, 1.15, 0.5], opacity: [0.2, 1, 0.2], rotate: [0, 25, 0]}}
              transition={{duration: 2.8, repeat: Infinity, ease: 'easeInOut'}}
              style={{transformOrigin: '164px 43px'}}
            >
              <path d="M164 36L166 41L171 43L166 45L164 50L162 45L157 43L162 41Z" fill="#E3B249" />
            </m.g>
            <m.g
              animate={{scale: [0.5, 1.1, 0.5], opacity: [0.2, 0.95, 0.2], rotate: [0, -25, 0]}}
              transition={{duration: 3.3, delay: 1.1, repeat: Infinity, ease: 'easeInOut'}}
              style={{transformOrigin: '214px 53px'}}
            >
              <path d="M214 48L215.5 51.5L219 53L215.5 54.5L214 58L212.5 54.5L209 53L212.5 51.5Z" fill="#145F4C" />
            </m.g>

            {/* Interactive Tap Spark Wave */}
            {burstKey > 0 && (
              <m.circle
                key={burstKey}
                cx="164"
                cy="86"
                r="24"
                stroke="#E3B249"
                strokeWidth="2.4"
                fill="none"
                initial={{scale: 0.7, opacity: 0.9}}
                animate={{scale: 2.7, opacity: 0}}
                transition={{duration: 0.75, ease: [0.22, 1, 0.36, 1]}}
                style={{transformOrigin: '164px 86px'}}
              />
            )}

            {/* Construction Barricade + Pulsing Safety Beacon */}
            <g>
              <line x1="224" y1="234" x2="221" y2="250" stroke="#535F5B" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="264" y1="234" x2="267" y2="250" stroke="#535F5B" strokeWidth="2.5" strokeLinecap="round" />
              <rect x="219" y="226" width="50" height="12" rx="3" fill="#F4C14E" stroke="#9B6E18" strokeWidth="1" />
              <path
                d="M227 226L222 238M237 226L232 238M247 226L242 238M257 226L252 238M266 226L262 238"
                stroke="#24302C"
                strokeWidth="3"
              />
              <m.circle
                cx="244"
                cy="221"
                r="9"
                fill="#E6533C"
                animate={{scale: [0.7, 1.8], opacity: [0.45, 0]}}
                transition={{duration: 1.4, repeat: Infinity, ease: 'easeOut'}}
                style={{transformOrigin: '244px 221px'}}
              />
              <m.circle
                cx="244"
                cy="221"
                r="4"
                fill="#E6533C"
                animate={{opacity: [1, 0.4, 1]}}
                transition={{duration: 1.4, repeat: Infinity, ease: 'easeInOut'}}
              />
            </g>

            {/* Traffic Cone */}
            <g>
              <path d="M72 250L77 234H83L88 250H72Z" fill="#DF533A" />
              <rect x="75.3" y="240" width="9.4" height="3" fill="#FFFFFF" />
              <rect x="69" y="249" width="22" height="3" rx="1.5" fill="#B83B26" />
            </g>

            {/* Compact Label Pill */}
            <g transform="translate(14, 14)">
              <rect width="122" height="24" rx="12" fill="#FFFFFF" fillOpacity="0.92" stroke="#D5C7B5" strokeWidth="1" />
              <m.circle
                cx="13"
                cy="12"
                r="3.5"
                fill="#A83B42"
                animate={{opacity: [1, 0.35, 1]}}
                transition={{duration: 1.4, repeat: Infinity, ease: 'easeInOut'}}
              />
              <text
                x="23"
                y="15.5"
                fill="#1E2F2A"
                fontSize="10"
                fontWeight="700"
                fontFamily="Inter, system-ui, sans-serif"
              >
                Ringin Contong
              </text>
            </g>
          </g>
        </svg>
      </m.button>
    </MotionConfig>
  );
}
