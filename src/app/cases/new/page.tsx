'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDataLayer } from '@/lib/db';
import { PersonForm } from '@/components';
import type { Person, MaritalStatus } from '@/lib/types';

export default function NewCasePage() {
  const router = useRouter();
  const { unitOfWork, isLoading, error } = useDataLayer();
  const [caseName, setCaseName] = useState('');

  const handleSubmit = async (personData: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!unitOfWork) throw new Error('Database not ready');

    // Create the deceased person
    const deceased = await unitOfWork.persons.create({
      ...personData,
      isDeceased: true,
    });

    // Create the case
    const inheritanceCase = await unitOfWork.cases.create({
      name: caseName || `${deceased.firstName} ${deceased.lastName} - Perintö`,
      deceasedId: deceased.id,
      dateOfDeath: personData.dateOfDeath || new Date().toISOString().split('T')[0],
      status: 'draft',
    });

    // Navigate to the case page
    router.push(`/cases/${inheritanceCase.id}`);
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
      <h1 className="page-title">Luo uusi perintötapaus</h1>

      <div className="card">
        <h2 className="section-title">Tapauksen nimi</h2>
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            value={caseName}
            onChange={(e) => setCaseName(e.target.value)}
            placeholder="esim. Matti Meikäläisen perintö"
          />
          <p className="form-help">
            Anna tapaukselle kuvaava nimi. Jos jätät tyhjäksi, nimi luodaan automaattisesti vainajan nimestä.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h2 className="section-title">Vainajan tiedot</h2>
        <p style={{ color: 'var(--secondary)', marginBottom: '1rem' }}>
          Syötä vainajan perustiedot. Nämä tiedot tarvitaan perinnön laskemiseen.
        </p>

        <PersonForm
          isDeceased={true}
          onSubmit={handleSubmit}
          onCancel={() => router.push('/cases')}
          submitLabel="Luo tapaus"
        />
      </div>

      <div className="alert alert-info" style={{ marginTop: '1rem' }}>
        <strong>Seuraavat vaiheet:</strong>
        <ol style={{ margin: '0.5rem 0 0 1.5rem' }}>
          <li>Lisää vainajan omaisuus ja velat</li>
          <li>Lisää perilliset (lapset, puoliso, vanhemmat, jne.)</li>
          <li>Laske perinnönjako</li>
        </ol>
      </div>
    </div>
  );
}
