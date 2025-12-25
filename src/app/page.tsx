'use client';

import Link from 'next/link';
import { useDataLayer } from '@/lib/db';
import { useEffect, useState } from 'react';
import type { InheritanceCase } from '@/lib/types';

export default function Home() {
  const { unitOfWork, isLoading, error } = useDataLayer();
  const [recentCases, setRecentCases] = useState<InheritanceCase[]>([]);

  useEffect(() => {
    if (unitOfWork) {
      unitOfWork.cases.findAll().then((cases) => {
        setRecentCases(cases.slice(-3).reverse());
      });
    }
  }, [unitOfWork]);

  if (isLoading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Ladataan...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <strong>Virhe:</strong> Tietokantaa ei voitu avata. {error.message}
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Tervetuloa Perintölaskuriin</h1>

      <div className="grid-2">
        <div className="card">
          <h2 className="section-title">Aloita uusi perintötapaus</h2>
          <p style={{ marginBottom: '1rem', color: 'var(--secondary)' }}>
            Luo uusi perintölaskelma. Syötä vainajan tiedot, lisää perilliset ja laske perinnönjako Suomen lain mukaan.
          </p>
          <Link href="/cases/new" className="btn btn-primary">
            Luo uusi tapaus
          </Link>
        </div>

        <div className="card">
          <h2 className="section-title">Viimeisimmät tapaukset</h2>
          {recentCases.length > 0 ? (
            <ul style={{ listStyle: 'none' }}>
              {recentCases.map((c) => (
                <li key={c.id} style={{ marginBottom: '0.5rem' }}>
                  <Link href={`/cases/${c.id}`}>
                    {c.name}
                    <span className={`badge badge-${c.status === 'calculated' ? 'success' : 'warning'}`} style={{ marginLeft: '0.5rem' }}>
                      {c.status === 'calculated' ? 'Laskettu' : c.status === 'finalized' ? 'Valmis' : 'Luonnos'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'var(--secondary)' }}>
              Ei vielä tapauksia. Luo ensimmäinen tapaus aloittaaksesi.
            </p>
          )}
          {recentCases.length > 0 && (
            <Link href="/cases" style={{ display: 'inline-block', marginTop: '1rem' }}>
              Näytä kaikki tapaukset →
            </Link>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Suomen perintölaki lyhyesti</h2>
        <div className="grid-3">
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>1. Parenteeli - Rintaperilliset</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
              Lapset ja heidän jälkeläisensä perivät ensisijaisesti. Kuolleen lapsen osuus siirtyy hänen lapsilleen (sijaantulo).
            </p>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>2. Parenteeli - Vanhemmat ja sisarukset</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
              Jos ei ole rintaperillisiä, perintö menee vanhemmille. Kuolleen vanhemman osuus menee sisaruksille.
            </p>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>3. Parenteeli - Isovanhemmat</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
              Isovanhemmat ja heidän lapsensa (tädit/sedät). HUOM: Serkut eivät peri Suomessa!
            </p>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--card-bg)', borderRadius: '6px' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Lesken asema</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
            <strong>Jos on lapsia:</strong> Leski ei peri, mutta hänellä on oikeus pitää hallinnassaan puolisoiden yhteinen koti.<br />
            <strong>Jos ei ole lapsia:</strong> Leski perii kaiken. Vainajan vanhemmilla on toissijainen perimysoikeus lesken kuoltua.
          </p>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <Link href="/info" className="btn btn-secondary">
            Lue lisää perintölaista →
          </Link>
        </div>
      </div>
    </div>
  );
}
