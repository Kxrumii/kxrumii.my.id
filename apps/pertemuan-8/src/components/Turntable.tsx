import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { coverUrl } from '../services/coverArt';
import { playedFraction, scrubTime as scrubTarget } from '../utils/player';
import { approach, clamp, RECORD_SPIN_DEG_PER_S } from '../utils/motion';
import { formatDuration } from '../utils/format';
import { enterIndex } from '../utils/transition';
import { SleeveArt } from './SleeveArt';

const SPIN_UP_RATE = 1.6;
const SPIN_DOWN_DEG_PER_S2 = 240;
/** Putaran pelan selama detail album dimuat ("cueing"), kira-kira 4 rpm. */
const CUE_DEG_PER_S = 24;
/** Satu putaran penuh saat di-scrub = sekian detik lagu (preview ±30 detik). */
const SECONDS_PER_TURN = 6;
/** Seek selama drag dibatasi supaya audio nggak dibanjiri perintah. */
const SCRUB_SEEK_MS = 80;
const SCRUB_MIN_DEG = 4;
/** Sudut tonearm: istirahat (di luar piringan), alur terluar, dan alur terdalam. */
const ARM_REST = -6;
const ARM_START = 18;
const ARM_END = 38;

interface TurntableProps {
  id: string;
  title: string;
  artist: string;
  /** Detail album masih dimuat: piringan berputar pelan dan LED berkedip. */
  cueing?: boolean;
}

const angleAt = (event: ReactPointerEvent, rect: DOMRect) =>
  (Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * 180) / Math.PI;

/**
 * Turntable: piringan berputar pelan (RECORD_SPIN_DEG_PER_S) saat lagu jalan (naik dan turun pelan seperti motor asli),
 * tonearm turun saat play dan bergeser ke dalam mengikuti posisi di album. Piringan bisa di-drag
 * memutar untuk maju/mundur (scrub); klik piringan atau tonearm = play/pause.
 * Rotasi ditulis langsung ke DOM di loop rAF yang cuma jalan selama piringan bergerak.
 */
export function Turntable({ id, title, artist, cueing = false }: TurntableProps) {
  const { playing, started, toggle, seek, snapshot, current, tracks } = usePlayer();
  const reduced = useReducedMotion();
  const disc = useRef<HTMLDivElement>(null);
  const spin = useRef({ angle: 0, omega: 0, raf: 0, last: 0, dragging: false, lastAngle: 0, scrub: 0, moved: false, startTime: 0, lastSeek: 0 });
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const timeRef = useRef(snapshot);
  timeRef.current = snapshot;

  useEffect(() => {
    const s = spin.current;
    const frame = (now: number) => {
      s.raf = 0;
      const dt = clamp((now - (s.last || now)) / 1000, 0, 0.05);
      s.last = now;
      const target = reduced ? 0 : playing ? RECORD_SPIN_DEG_PER_S : cueing ? CUE_DEG_PER_S : 0;
      if (!s.dragging) {
        if (s.omega < target) s.omega = approach(s.omega, target, dt, SPIN_UP_RATE);
        else s.omega = Math.max(target, s.omega - SPIN_DOWN_DEG_PER_S2 * dt);
        s.angle = (s.angle + s.omega * dt) % 360;
      }
      if (disc.current) disc.current.style.transform = `rotate(${s.angle.toFixed(2)}deg)`;
      if (s.dragging || s.omega > 0 || target > 0) s.raf = requestAnimationFrame(frame);
      else s.last = 0;
    };
    if (!s.raf) s.raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [playing, reduced, cueing]);

  const kick = () => {
    const s = spin.current;
    if (!s.raf && disc.current) disc.current.style.transform = `rotate(${s.angle.toFixed(2)}deg)`;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const s = spin.current;
    s.dragging = true;
    s.moved = false;
    s.scrub = 0;
    s.startTime = timeRef.current.currentTime;
    s.lastSeek = 0;
    s.lastAngle = angleAt(event, event.currentTarget.getBoundingClientRect());
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s.dragging) return;
    const angle = angleAt(event, event.currentTarget.getBoundingClientRect());
    let delta = angle - s.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    s.lastAngle = angle;
    s.scrub += delta;
    s.angle = (s.angle + delta + 360) % 360;
    if (Math.abs(s.scrub) >= SCRUB_MIN_DEG) s.moved = true;
    kick();
    if (s.moved && started) {
      // Scrub sungguhan: posisi lagu ikut berubah selama piringan diputar tangan.
      const target = scrubTarget(s.startTime, s.scrub, timeRef.current.duration, SECONDS_PER_TURN);
      setScrubTime(target);
      if (event.timeStamp - s.lastSeek > SCRUB_SEEK_MS) {
        s.lastSeek = event.timeStamp;
        seek(target);
      }
    }
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s.dragging) return;
    s.dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (s.moved && started && scrubTime !== null) seek(scrubTime);
    else if (!s.moved) toggle();
    setScrubTime(null);
  };

  const fraction = playedFraction(snapshot);
  const progress = current === null || tracks.length === 0 ? 0 : (current + fraction) / tracks.length;
  const arm = started ? ARM_START + (ARM_END - ARM_START) * progress : ARM_REST;

  return (
    <div className={`turntable${playing ? ' is-playing' : ''}${started ? ' is-started' : ''}${cueing ? ' is-cueing' : ''}`}>
      {/* Masuk ala "vinyl jatuh": plinth naik, sleeve meluncur dari kiri, piringan jatuh ke platter (CSS data-enter). */}
      <div className="turntable__sleeve" data-enter="sleeve" style={enterIndex(1)}>
        <SleeveArt id={id} title={title} artist={artist} size={500} loading="eager" />
      </div>
      <div className="turntable__plinth" data-enter="" style={enterIndex(0)}>
        <div className="turntable__platter">
          <div
            className="turntable__record"
            data-enter="drop"
            style={enterIndex(2)}
            role="button"
            tabIndex={0}
            aria-label={playing ? 'Pause (drag the record to scrub)' : 'Play (drag the record to scrub)'}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggle();
              }
            }}
          >
            <div ref={disc} className="turntable__disc">
              <div className="turntable__label">
                <img src={coverUrl(id, 500)} alt="" crossOrigin="anonymous" decoding="async" draggable={false} />
              </div>
            </div>
            <div className="turntable__sheen" aria-hidden="true" />
            <div className="turntable__spindle" aria-hidden="true" />
            {scrubTime !== null && <span className="turntable__scrub mono">{formatDuration(scrubTime * 1000)}</span>}
          </div>
        </div>
        <button
          type="button"
          className={`turntable__arm${playing ? '' : ' is-lifted'}`}
          style={{ '--arm': `${arm.toFixed(2)}deg` } as CSSProperties}
          aria-label={playing ? 'Lift the needle (pause)' : 'Drop the needle (play)'}
          onClick={toggle}
        >
          <svg viewBox="0 0 120 520" aria-hidden="true">
            <circle cx="60" cy="56" r="44" className="turntable__arm-base" />
            <circle cx="60" cy="56" r="18" className="turntable__arm-pivot" />
            <path d="M60 56 L60 400 L42 460" className="turntable__arm-rod" />
            <rect x="22" y="448" width="36" height="52" rx="5" transform="rotate(18 40 474)" className="turntable__arm-head" />
          </svg>
        </button>
        <span className="turntable__speed mono" aria-hidden="true">33⅓</span>
        <span className="turntable__led" aria-hidden="true" />
      </div>
    </div>
  );
}
