'use client';

import React, { useState } from 'react';
import type { Person, RelationshipType, MaritalStatus } from '@/lib/types';

interface RelativeFormData {
  person: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>;
  relationshipType: RelationshipType;
  isAdopted: boolean;
}

interface RelativeFormProps {
  onSubmit: (data: RelativeFormData) => Promise<void>;
  onCancel: () => void;
}

const relationshipLabels: Record<RelationshipType, string> = {
  child: 'Lapsi',
  grandchild: 'Lapsenlapsi',
  great_grandchild: 'Lapsenlapsenlapsi',
  spouse: 'Puoliso',
  parent: 'Vanhempi',
  sibling: 'Sisarus',
  niece_nephew: 'Sisaren/veljen lapsi',
  grandparent: 'Isovanhempi',
  aunt_uncle: 'Täti/setä/eno',
  adopted_child: 'Adoptiolapsi',
  step_child: 'Lapsipuoli (ei perintöoikeutta)',
};

const relationshipGroups = [
  {
    label: '1. Parenteeli - Rintaperilliset',
    types: ['child', 'adopted_child', 'grandchild', 'great_grandchild'] as RelationshipType[],
  },
  {
    label: 'Puoliso',
    types: ['spouse'] as RelationshipType[],
  },
  {
    label: '2. Parenteeli - Vanhemmat ja sisarukset',
    types: ['parent', 'sibling', 'niece_nephew'] as RelationshipType[],
  },
  {
    label: '3. Parenteeli - Isovanhemmat',
    types: ['grandparent', 'aunt_uncle'] as RelationshipType[],
  },
  {
    label: 'Muut (ei perintöoikeutta)',
    types: ['step_child'] as RelationshipType[],
  },
];

export function RelativeForm({ onSubmit, onCancel }: RelativeFormProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [isDeceased, setIsDeceased] = useState(false);
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('single');
  const [relationshipType, setRelationshipType] = useState<RelationshipType>('child');
  const [isAdopted, setIsAdopted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim()) {
      setError('Etu- ja sukunimi ovat pakollisia');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        person: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth: dateOfBirth || undefined,
          dateOfDeath: isDeceased ? dateOfDeath : undefined,
          isDeceased,
          maritalStatus,
        },
        relationshipType,
        isAdopted,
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
        <label className="form-label" htmlFor="relationshipType">
          Sukulaisuussuhde vainajaan *
        </label>
        <select
          id="relationshipType"
          className="form-select"
          value={relationshipType}
          onChange={(e) => setRelationshipType(e.target.value as RelationshipType)}
        >
          {relationshipGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.types.map((type) => (
                <option key={type} value={type}>
                  {relationshipLabels[type]}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {relationshipType === 'step_child' && (
          <p className="form-help" style={{ color: 'var(--warning)' }}>
            Huom: Lapsipuolilla ei ole perintöoikeutta ellei heitä ole adoptoitu.
          </p>
        )}
      </div>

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
      </div>

      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={isDeceased}
            onChange={(e) => setIsDeceased(e.target.checked)}
          />
          Henkilö on kuollut (sijaantulo-oikeus siirtyy hänen perillisilleen)
        </label>
      </div>

      {isDeceased && (
        <div className="form-group">
          <label className="form-label" htmlFor="dateOfDeath">
            Kuolinpäivä
          </label>
          <input
            type="date"
            id="dateOfDeath"
            className="form-input"
            value={dateOfDeath}
            onChange={(e) => setDateOfDeath(e.target.value)}
          />
          <p className="form-help">
            Jos tämä henkilö on kuollut ennen vainajaa, hänen osuutensa siirtyy hänen lapsilleen.
          </p>
        </div>
      )}

      {(relationshipType === 'child' || relationshipType === 'adopted_child') && (
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={isAdopted}
              onChange={(e) => setIsAdopted(e.target.checked)}
            />
            Adoptoitu (adoptiolapsilla on samat perintöoikeudet kuin biologisilla lapsilla)
          </label>
        </div>
      )}

      <div className="btn-group" style={{ marginTop: '1.5rem' }}>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Lisätään...' : 'Lisää sukulainen'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Peruuta
        </button>
      </div>
    </form>
  );
}
