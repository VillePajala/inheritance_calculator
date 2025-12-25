'use client';

import React, { useState } from 'react';
import type { Asset, AssetType, CaseId } from '@/lib/types';

interface AssetFormProps {
  caseId: CaseId;
  onSubmit: (data: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCancel: () => void;
}

const assetTypeLabels: Record<AssetType, string> = {
  real_estate: 'Kiinteistö',
  bank_account: 'Pankkitili',
  investment: 'Sijoitus',
  vehicle: 'Ajoneuvo',
  valuable_item: 'Arvoesine',
  insurance: 'Vakuutus',
  pension: 'Eläke',
  debt: 'Velka',
  other: 'Muu',
};

export function AssetForm({ caseId, onSubmit, onCancel }: AssetFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<AssetType>('bank_account');
  const [value, setValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Nimi on pakollinen');
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      setError('Arvo on pakollinen ja sen on oltava numero');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        caseId,
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        value: type === 'debt' ? -Math.abs(numValue) : Math.abs(numValue),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tallennus epäonnistui');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group">
        <label className="form-label" htmlFor="type">
          Tyyppi *
        </label>
        <select
          id="type"
          className="form-select"
          value={type}
          onChange={(e) => setType(e.target.value as AssetType)}
        >
          {Object.entries(assetTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {type === 'debt' && (
          <p className="form-help" style={{ color: 'var(--warning)' }}>
            Velat vähennetään jäämistön arvosta ennen perinnönjakoa.
          </p>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="name">
          Nimi *
        </label>
        <input
          type="text"
          id="name"
          className="form-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={type === 'debt' ? 'esim. Asuntolaina' : 'esim. Kesämökki'}
          required
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="description">
          Kuvaus
        </label>
        <textarea
          id="description"
          className="form-textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="Valinnainen lisätietoa"
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="value">
          Arvo (€) *
        </label>
        <input
          type="number"
          id="value"
          className="form-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          step="0.01"
          min="0"
          placeholder="0.00"
          required
        />
        <p className="form-help">
          {type === 'debt' ? 'Syötä velan määrä positiivisena lukuna.' : 'Syötä omaisuuden arvo euroina.'}
        </p>
      </div>

      <div className="btn-group" style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Lisätään...' : 'Lisää omaisuus'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Peruuta
        </button>
      </div>
    </form>
  );
}
