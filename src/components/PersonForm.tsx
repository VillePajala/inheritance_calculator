'use client';

import React, { useState } from 'react';
import type { Person, MaritalStatus } from '@/lib/types';

interface PersonFormProps {
  initialData?: Partial<Person>;
  onSubmit: (data: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCancel?: () => void;
  isDeceased?: boolean;
  submitLabel?: string;
}

export function PersonForm({
  initialData,
  onSubmit,
  onCancel,
  isDeceased = false,
  submitLabel = 'Tallenna',
}: PersonFormProps) {
  const [firstName, setFirstName] = useState(initialData?.firstName || '');
  const [lastName, setLastName] = useState(initialData?.lastName || '');
  const [dateOfBirth, setDateOfBirth] = useState(initialData?.dateOfBirth || '');
  const [dateOfDeath, setDateOfDeath] = useState(initialData?.dateOfDeath || '');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>(
    initialData?.maritalStatus || 'single'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim()) {
      setError('Etu- ja sukunimi ovat pakollisia');
      return;
    }

    if (isDeceased && !dateOfDeath) {
      setError('Kuolinpäivä on pakollinen vainajalle');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth: dateOfBirth || undefined,
        dateOfDeath: isDeceased ? dateOfDeath : undefined,
        isDeceased,
        maritalStatus,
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

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="firstName">
            Etunimi *
          </label>
          <input
            type="text"
            id="firstName"
            className="form-input"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="lastName">
            Sukunimi *
          </label>
          <input
            type="text"
            id="lastName"
            className="form-input"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="form-label" htmlFor="dateOfBirth">
            Syntymäaika
          </label>
          <input
            type="date"
            id="dateOfBirth"
            className="form-input"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
          />
        </div>

        {isDeceased && (
          <div className="form-group">
            <label className="form-label" htmlFor="dateOfDeath">
              Kuolinpäivä *
            </label>
            <input
              type="date"
              id="dateOfDeath"
              className="form-input"
              value={dateOfDeath}
              onChange={(e) => setDateOfDeath(e.target.value)}
              required
            />
          </div>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="maritalStatus">
          Siviilisääty
        </label>
        <select
          id="maritalStatus"
          className="form-select"
          value={maritalStatus}
          onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus)}
        >
          <option value="single">Naimaton</option>
          <option value="married">Naimisissa</option>
          <option value="divorced">Eronnut</option>
          <option value="widowed">Leski</option>
          <option value="registered_partnership">Rekisteröity parisuhde</option>
        </select>
      </div>

      <div className="btn-group" style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Tallennetaan...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Peruuta
          </button>
        )}
      </div>
    </form>
  );
}
