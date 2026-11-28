import { coverUrl } from '../services/coverArt';

interface VinylDiscProps {
  id: string;
  spinning?: boolean;
  className?: string;
}

/** Piringan vinyl CSS: alur dari gradient, label tengah = cover album. */
export function VinylDisc({ id, spinning = false, className = '' }: VinylDiscProps) {
  return (
    <div className={`vinyl ${spinning ? 'is-spinning' : ''} ${className}`} aria-hidden="true">
      <div className="vinyl__grooves" />
      <div className="vinyl__label" style={{ backgroundImage: `url("${coverUrl(id, 250)}")` }} />
      <div className="vinyl__hole" />
      <div className="vinyl__sheen" />
    </div>
  );
}
