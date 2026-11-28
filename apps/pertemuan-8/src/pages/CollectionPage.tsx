import { Link } from 'react-router';
import { SleeveArt } from '../components/SleeveArt';
import { StatusView } from '../components/StatusView';
import { useCollection } from '../context/CollectionContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStageScene } from '../hooks/useStageScene';
import { HIDDEN } from '../scene/types';

const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

/** Koleksi pribadi: rilisan yang disimpan beserta catatannya (global state). */
export function CollectionPage() {
  usePageTitle('Koleksi');
  useStageScene(() => HIDDEN, 'hidden');
  const { saved, remove } = useCollection();

  return (
    <section className="collection-page">
      <header className="page-head">
        <h1 className="page-title">Koleksi</h1>
        <p className="page-lede">Rilisan yang kamu simpan dan catatan dengarmu. Semuanya tersimpan di browser ini.</p>
      </header>

      {saved.length === 0 ? (
        <StatusView
          kind="empty"
          title="Koleksimu masih kosong."
          message="Simpan rilisan dari rak atau Index, atau tulis catatan di halaman detailnya."
          action={<Link to="/" className="btn btn--solid">Buka rak vinyl</Link>}
        />
      ) : (
        <ul className="collection-grid">
          {saved.map((item) => (
            <li key={item.id} className="collection-card">
              <Link to={`/catalog/${item.id}`} className="collection-card__link">
                <SleeveArt id={item.id} title={item.title} artist={item.artist} size={250} />
                <span className="collection-card__title">{item.title}</span>
                <span className="collection-card__artist">
                  {item.artist}
                  {item.year && ` · ${item.year}`}
                </span>
              </Link>
              {item.note ? (
                <blockquote className="collection-card__note">
                  <p className="stars-static" aria-label={`Rating ${item.note.rating} dari 5`}>
                    {'★'.repeat(item.note.rating)}
                    <span aria-hidden="true">{'★'.repeat(5 - item.note.rating)}</span>
                  </p>
                  <p>{item.note.text}</p>
                </blockquote>
              ) : (
                <Link to={`/catalog/${item.id}#catatan`} className="collection-card__add">+ Tulis catatan</Link>
              )}
              <div className="collection-card__foot">
                <span>Disimpan {dateFormat.format(new Date(item.savedAt))}</span>
                <button type="button" className="link-button" onClick={() => remove(item.id)}>Hapus</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
