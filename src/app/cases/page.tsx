'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDataLayer } from '@/lib/db';
import type { InheritanceCase, Person } from '@/lib/types';

export default function CasesPage() {
  const { unitOfWork, isLoading, error } = useDataLayer();
  const [cases, setCases] = useState<Array<InheritanceCase & { deceased?: Person }>>([]);

  useEffect(() => {
    if (unitOfWork) {
      loadCases();
    }
  }, [unitOfWork]);

  const loadCases = async () => {
    if (!unitOfWork) return;
    const allCases = await unitOfWork.cases.findAll();
    const casesWithDeceased = await Promise.all(
      allCases.map(async (c) => {
        const deceased = await unitOfWork.persons.findById(c.deceasedId);
        return { ...c, deceased: deceased || undefined };
      })
    );
    setCases(casesWithDeceased.reverse()); // Most recent first
  };

  const handleDelete = async (id: string) => {
    if (!unitOfWork) return;
    if (!confirm('Haluatko varmasti poistaa tämän tapauksen?')) return;

    await unitOfWork.cases.delete(id);
    await loadCases();
  };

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
        <strong>Virhe:</strong> {error.message}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Perintötapaukset</h1>
        <Link href="/cases/new" className="btn btn-primary">
          Luo uusi tapaus
        </Link>
      </div>

      {cases.length === 0 ? (
        <div className="empty-state">
          <h3>Ei vielä tapauksia</h3>
          <p>Luo ensimmäinen perintötapaus aloittaaksesi.</p>
          <Link href="/cases/new" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Luo uusi tapaus
          </Link>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Tapauksen nimi</th>
                <th>Vainaja</th>
                <th>Kuolinpäivä</th>
                <th>Tila</th>
                <th>Toiminnot</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/cases/${c.id}`} style={{ fontWeight: 500 }}>
                      {c.name}
                    </Link>
                  </td>
                  <td>
                    {c.deceased
                      ? `${c.deceased.firstName} ${c.deceased.lastName}`
                      : '-'}
                  </td>
                  <td>
                    {new Date(c.dateOfDeath).toLocaleDateString('fi-FI')}
                  </td>
                  <td>
                    <span
                      className={`badge badge-${
                        c.status === 'calculated'
                          ? 'success'
                          : c.status === 'finalized'
                          ? 'primary'
                          : 'warning'
                      }`}
                    >
                      {c.status === 'calculated'
                        ? 'Laskettu'
                        : c.status === 'finalized'
                        ? 'Valmis'
                        : 'Luonnos'}
                    </span>
                  </td>
                  <td>
                    <div className="btn-group">
                      <Link href={`/cases/${c.id}`} className="btn btn-secondary btn-small">
                        Avaa
                      </Link>
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="btn btn-danger btn-small"
                      >
                        Poista
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
