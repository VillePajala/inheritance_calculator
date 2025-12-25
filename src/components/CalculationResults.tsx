'use client';

import React from 'react';
import type { InheritanceCalculation, RelationshipType } from '@/lib/types';

interface CalculationResultsProps {
  calculation: InheritanceCalculation;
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
  step_child: 'Lapsipuoli',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fi-FI', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount);
}

function formatPercentage(percentage: number): string {
  return `${percentage.toFixed(1)} %`;
}

export function CalculationResults({ calculation }: CalculationResultsProps) {
  return (
    <div>
      {/* Estate Summary */}
      <div className="card">
        <h3 className="section-title">Jäämistön yhteenveto</h3>
        <div className="result-item">
          <span className="result-label">Varallisuus yhteensä</span>
          <span className="result-value" style={{ color: 'var(--success)' }}>
            {formatCurrency(calculation.totalAssets)}
          </span>
        </div>
        <div className="result-item">
          <span className="result-label">Velat yhteensä</span>
          <span className="result-value" style={{ color: 'var(--error)' }}>
            {formatCurrency(calculation.totalDebts)}
          </span>
        </div>
        <div className="result-item" style={{ background: 'var(--card-bg)', margin: '0 -1rem', padding: '1rem' }}>
          <span className="result-label" style={{ fontWeight: 700, fontSize: '1.125rem' }}>
            Jaettava jäämistö
          </span>
          <span className="result-value" style={{ fontSize: '1.5rem' }}>
            {formatCurrency(calculation.netEstate)}
          </span>
        </div>
      </div>

      {/* Warnings */}
      {calculation.warnings.length > 0 && (
        <div className="alert alert-warning" style={{ marginTop: '1rem' }}>
          <strong>Huomioitavaa:</strong>
          <ul style={{ margin: '0.5rem 0 0 1.5rem' }}>
            {calculation.warnings.map((warning, i) => (
              <li key={i}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Notes */}
      {calculation.notes.length > 0 && (
        <div className="alert alert-info" style={{ marginTop: '1rem' }}>
          <strong>Laskennan perusteet:</strong>
          <ul style={{ margin: '0.5rem 0 0 1.5rem' }}>
            {calculation.notes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Spouse Share */}
      {calculation.spouseShare && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <h3 className="section-title">Lesken asema</h3>
          <div className="relative-card" style={{ background: 'var(--background)' }}>
            <div className="relative-info">
              <div className="relative-name">Leski</div>
              <div className="relative-type">
                {calculation.spouseShare.hasRightToRemain && (
                  <span className="badge badge-primary" style={{ marginRight: '0.5rem' }}>
                    Hallintaoikeus
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--secondary)', marginTop: '0.5rem' }}>
                {calculation.spouseShare.explanation}
              </p>
            </div>
            <div className="relative-share">
              <div className="amount">{formatCurrency(calculation.spouseShare.share)}</div>
              <div className="percentage">{formatPercentage(calculation.spouseShare.percentage)}</div>
            </div>
          </div>
        </div>
      )}

      {/* Heir Shares */}
      {calculation.shares.length > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <h3 className="section-title">Perillisten osuudet</h3>
          {calculation.shares.map((share) => (
            <div key={share.personId} className="relative-card" style={{ background: 'var(--background)' }}>
              <div className="relative-info">
                <div className="relative-name">
                  {share.person.firstName} {share.person.lastName}
                </div>
                <div className="relative-type">
                  {relationshipLabels[share.relationshipType]}
                  {share.throughRepresentation && (
                    <span className="badge badge-warning" style={{ marginLeft: '0.5rem' }}>
                      Sijaantulo
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--secondary)', marginTop: '0.5rem' }}>
                  {share.explanation}
                </p>
                {share.forcedShare > 0 && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--warning)', marginTop: '0.25rem' }}>
                    Lakiosa (min. perintö): {formatCurrency(share.forcedShare)} ({formatPercentage(share.forcedSharePercentage)})
                  </p>
                )}
              </div>
              <div className="relative-share">
                <div className="amount">{formatCurrency(share.finalShare)}</div>
                <div className="percentage">{formatPercentage(share.finalPercentage)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No Heirs */}
      {calculation.goesToState && (
        <div className="alert alert-warning" style={{ marginTop: '1rem' }}>
          <strong>Ei perillisiä</strong>
          <p>Koska vainajalla ei ole perillisiä eikä testamenttia, omaisuus siirtyy Suomen valtiolle.</p>
          <p style={{ marginTop: '0.5rem', fontWeight: 600 }}>
            Valtiolle: {formatCurrency(calculation.netEstate)}
          </p>
        </div>
      )}

      {/* Calculation Timestamp */}
      <p style={{ textAlign: 'center', color: 'var(--secondary)', fontSize: '0.75rem', marginTop: '1.5rem' }}>
        Laskettu: {new Date(calculation.calculatedAt).toLocaleString('fi-FI')}
      </p>
    </div>
  );
}
