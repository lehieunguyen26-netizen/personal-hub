import React from 'react';

type Pt = [number, number];

/** Nối các điểm thành đường cong mềm (Catmull-Rom -> Bezier), khép kín xuống đáy tranh. */
function ridge(points: Pt[], bottom = 900, width = 1600): string {
  const p = points;
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] || p2;
    const t = 0.18;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return `${d} L${width},${bottom} L0,${bottom} Z`;
}

const FAR: Pt[] = [[0, 520], [110, 470], [230, 500], [370, 380], [470, 445], [560, 400], [700, 500], [820, 430], [950, 300], [1060, 425], [1160, 385], [1300, 470], [1420, 335], [1520, 420], [1600, 385]];
const MID: Pt[] = [[0, 640], [100, 565], [220, 605], [335, 470], [440, 565], [545, 525], [670, 640], [790, 600], [905, 525], [1015, 610], [1125, 565], [1245, 425], [1355, 545], [1465, 505], [1600, 590]];
const NEAR_L: Pt[] = [[0, 735], [55, 640], [140, 560], [215, 625], [290, 700], [380, 790], [430, 900]];
const NEAR_R: Pt[] = [[1600, 700], [1530, 610], [1440, 565], [1360, 650], [1300, 770], [1250, 900]];

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><g className="pine-sway" style={{ animationDelay: `${(x % 7) * -0.9}s` }} stroke="#5A4936" strokeLinecap="round" fill="none">
      <path d="M0,0 C-2,-22 2,-44 0,-70" strokeWidth="3" />
      <path d="M0,-24 C-16,-26 -30,-20 -38,-12 M0,-24 C14,-26 28,-20 36,-12" strokeWidth="2.4" />
      <path d="M0,-42 C-14,-45 -26,-40 -32,-32 M0,-42 C12,-45 24,-40 30,-32" strokeWidth="2.4" />
      <path d="M0,-58 C-10,-60 -18,-56 -22,-50 M0,-58 C9,-60 17,-56 21,-50" strokeWidth="2.2" />
      <path d="M0,-70 C-5,-74 -8,-72 -10,-68 M0,-70 C5,-74 8,-72 10,-68" strokeWidth="2" />
    </g></g>
  );
}

function Cloud({ x, y, s = 1, cls }: { x: number; y: number; s?: number; cls: string }) {
  return (
    <g className={cls} opacity="0.85">
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="#FBF8F0">
        <ellipse cx="0" cy="0" rx="120" ry="20" fillOpacity="0.55" />
        <ellipse cx="-40" cy="-14" rx="62" ry="18" fillOpacity="0.6" />
        <ellipse cx="40" cy="-10" rx="70" ry="16" fillOpacity="0.55" />
        <ellipse cx="80" cy="4" rx="80" ry="12" fillOpacity="0.4" />
      </g>
    </g>
  );
}

function Petal({ left, dur, delay, size }: { left: string; dur: string; delay: string; size: number }) {
  return (
    <div className="petal absolute top-0" style={{ left, ['--dur' as string]: dur, ['--delay' as string]: delay }}>
      <svg width={size} height={size} viewBox="0 0 10 10"><path d="M5,0 C9,2 9,7 5,10 C1,7 1,2 5,0 Z" fill="#E7B8A8" fillOpacity="0.8" /></svg>
    </div>
  );
}

function Bird({ top, dur, delay, scale }: { top: string; dur: string; delay: string; scale: number }) {
  return (
    <div className="bird absolute left-0" style={{ top, ['--dur' as string]: dur, ['--delay' as string]: delay }}>
      <svg width={26 * scale} height={12 * scale} viewBox="0 0 26 12" fill="none" stroke="#5A4936" strokeWidth="1.6" strokeLinecap="round">
        <path d="M1,8 Q7,0 13,7 Q19,0 25,8" />
      </svg>
    </div>
  );
}

/** Cảnh sơn thủy tĩnh (SVG) + chuyển động nhẹ bằng CSS transform: mây, chim, ánh mặt trời. */
export default function LandscapeBackground() {
  return (
    <div
      aria-hidden="true"
      className="scenery pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ background: 'linear-gradient(180deg,#F8F4EA 0%,#F2EAD6 45%,#E8D9B8 100%)' }}
    >
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id="sunHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E9CF93" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#E9CF93" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#E9CF93" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mistGrad" x1="0" x2="1">
            <stop offset="0%" stopColor="#F8F4EA" stopOpacity="0" />
            <stop offset="50%" stopColor="#F8F4EA" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#F8F4EA" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="farFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8CCC2" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#B8CCC2" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="midFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#829A91" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#829A91" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="nearFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5F7A70" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#5F7A70" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8CCC2" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#E8D9B8" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Tia nắng xoay chậm */}
        <g className="sun-rays" opacity="0.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d="M1235,235 L1218,-120 L1252,-120 Z" fill="#E9CF93" fillOpacity="0.12" transform={`rotate(${i * 30} 1235 235)`} />
          ))}
        </g>

        {/* Mặt trời */}
        <g className="sun-glow">
          <circle cx="1235" cy="235" r="210" fill="url(#sunHalo)" />
          <circle cx="1235" cy="235" r="46" fill="#E6C98A" fillOpacity="0.8" />
        </g>

        {/* Núi xa */}
        <g className="float-far"><path d={ridge(FAR)} fill="url(#farFade)" /></g>
        <Cloud x={-260} y={190} s={1.2} cls="cloud-a" />
        <Cloud x={380} y={120} s={0.8} cls="cloud-b" />
        <Cloud x={820} y={230} s={1} cls="cloud-c" />
        <g className="mist-a"><rect x="-200" y="430" width="2000" height="70" fill="url(#mistGrad)" opacity="0.8" /></g>

        {/* Núi giữa */}
        <g className="float-mid"><path d={ridge(MID)} fill="url(#midFade)" /></g>
        {/* Thác nước */}
        <g>
          <path d="M338,560 C334,590 342,620 336,660" stroke="#F8F4EA" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85" />
          <path className="fall" d="M338,560 C334,590 342,620 336,660" stroke="#B8CCC2" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="8 16" fill="none" />
        </g>
        <g>
          <ellipse className="puff" cx="336" cy="664" rx="26" ry="9" fill="#F8F4EA" />
          <ellipse className="puff puff2" cx="326" cy="660" rx="18" ry="7" fill="#F8F4EA" />
          <ellipse className="puff puff3" cx="348" cy="662" rx="20" ry="7" fill="#F8F4EA" />
        </g>
        <g className="mist-b"><rect x="-200" y="560" width="2000" height="90" fill="url(#mistGrad)" opacity="0.85" /></g>

        {/* Núi gần */}
        <path d={ridge(NEAR_L)} fill="url(#nearFade)" />
        <path d={ridge(NEAR_R)} fill="url(#nearFade)" />

        {/* Đình cổ trên đỉnh núi bên phải */}
        <g transform="translate(1392 566)" fill="#78634B" fillOpacity="0.85">
          <path d="M-44,-32 Q-20,-30 0,-56 Q20,-30 44,-32 Q24,-24 16,-26 L-16,-26 Q-24,-24 -44,-32 Z" />
          <rect x="-26" y="-26" width="4" height="26" />
          <rect x="22" y="-26" width="4" height="26" />
          <rect x="-34" y="-1" width="68" height="5" />
          <rect x="-2" y="-62" width="4" height="10" />
        </g>
        <g transform="translate(1262 700)"><Pine x={0} y={0} s={0.9} /></g>

        {/* Cây tùng bên trái */}
        <Pine x={118} y={668} s={1.2} />
        <Pine x={170} y={690} s={0.85} />
        <Pine x={64} y={706} s={0.95} />

        {/* Hồ nước và cầu đá */}
        <rect x="0" y="790" width="1600" height="110" fill="url(#lake)" />
        <g stroke="#F8F4EA" strokeOpacity="0.75" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path className="ripple r1" d="M620,830 H760" />
          <path className="ripple r2" d="M860,850 H1010" />
          <path className="ripple r3" d="M540,872 H690" />
          <path className="ripple r4" d="M1060,826 H1190" />
          <path className="ripple r5" d="M780,884 H900" />
          <path className="ripple r2" d="M200,845 H320" />
        </g>
        {/* Thuyền nhỏ trôi trên hồ */}
        <g transform="translate(120 826)"><g className="boat-drift">
          <g className="boat-bob">
            <path d="M0,0 Q40,16 90,0 Z" fill="#78634B" fillOpacity="0.8" />
            <path d="M44,0 V-38" stroke="#78634B" strokeOpacity="0.8" strokeWidth="2.5" />
            <path d="M46,-36 Q74,-22 46,-6 Z" fill="#F8F4EA" fillOpacity="0.9" stroke="#78634B" strokeOpacity="0.5" />
          </g>
        </g></g>
        <g fill="none" stroke="#78634B" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round">
          <path d="M470,806 Q600,744 730,806" />
          <path d="M470,806 H730" strokeWidth="3" />
        </g>
        <path d="M470,806 Q600,748 730,806 L730,816 Q600,758 470,816 Z" fill="#78634B" fillOpacity="0.5" />
        <path d="M540,796 L540,780 M600,778 L600,760 M660,796 L660,780" stroke="#78634B" strokeOpacity="0.6" strokeWidth="3" />
        <g className="mist-a"><rect x="-200" y="770" width="2000" height="60" fill="url(#mistGrad)" opacity="0.7" /></g>
      </svg>

      {/* Đàn chim bay ngang bầu trời */}
      <Bird top="13%" dur="70s" delay="-12s" scale={1} />
      <Bird top="16%" dur="70s" delay="-9s" scale={0.8} />
      <Bird top="19%" dur="70s" delay="-14s" scale={0.65} />
      <Bird top="27%" dur="95s" delay="-50s" scale={0.8} />
      <Bird top="30%" dur="95s" delay="-47s" scale={0.6} />

      {/* Cánh hoa / lá nhẹ rơi */}
      <Petal left="8%" dur="22s" delay="-3s" size={10} />
      <Petal left="22%" dur="28s" delay="-14s" size={8} />
      <Petal left="41%" dur="25s" delay="-8s" size={9} />
      <Petal left="63%" dur="30s" delay="-20s" size={8} />
      <Petal left="78%" dur="24s" delay="-5s" size={10} />
      <Petal left="92%" dur="27s" delay="-17s" size={7} />

      {/* Lớp phủ giúp chữ luôn dễ đọc */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(245,240,230,.55),rgba(245,240,230,.18) 55%,rgba(245,240,230,.35))' }} />
    </div>
  );
}
