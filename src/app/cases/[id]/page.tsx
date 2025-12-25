'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDataLayer } from '@/lib/db';
import { RelativeForm, AssetForm, CalculationResults } from '@/components';
import { createInheritanceCalculator } from '@/lib/services';
import type {
  InheritanceCase,
  Person,
  Relationship,
  Asset,
  InheritanceCalculation,
  RelationshipType,
  AssetType,
} from '@/lib/types';

type Tab = 'relatives' | 'assets' | 'calculation';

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

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fi-FI', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount);
}

export default function CaseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const caseId = params.id as string;
  const { unitOfWork, isLoading: dbLoading, error: dbError } = useDataLayer();

  const [activeTab, setActiveTab] = useState<Tab>('relatives');
  const [inheritanceCase, setInheritanceCase] = useState<InheritanceCase | null>(null);
  const [deceased, setDeceased] = useState<Person | null>(null);
  const [relatives, setRelatives] = useState<Array<{ person: Person; relationship: Relationship }>>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [calculation, setCalculation] = useState<InheritanceCalculation | null>(null);
  const [showRelativeForm, setShowRelativeForm] = useState(false);
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!unitOfWork) return;

    try {
      const caseData = await unitOfWork.cases.findById(caseId);
      if (!caseData) {
        setError('Tapausta ei löytynyt');
        return;
      }
      setInheritanceCase(caseData);

      const deceasedData = await unitOfWork.persons.findById(caseData.deceasedId);
      setDeceased(deceasedData);

      const relativesData = await unitOfWork.relationships.findRelatives(caseData.deceasedId);
      setRelatives(relativesData);

      const assetsData = await unitOfWork.assets.findByCaseId(caseId);
      setAssets(assetsData);

      const calcData = await unitOfWork.calculations.findByCaseId(caseId);
      setCalculation(calcData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Virhe ladattaessa tietoja');
    }
  }, [unitOfWork, caseId]);

  useEffect(() => {
    if (unitOfWork) {
      loadData();
    }
  }, [unitOfWork, loadData]);

  const handleAddRelative = async (data: {
    person: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>;
    relationshipType: RelationshipType;
    isAdopted: boolean;
  }) => {
    if (!unitOfWork || !deceased) throw new Error('Database not ready');

    const person = await unitOfWork.persons.create(data.person);
    await unitOfWork.relationships.create({
      personId: person.id,
      relatedToId: deceased.id,
      relationshipType: data.relationshipType,
      isAdopted: data.isAdopted,
    });

    setShowRelativeForm(false);
    await loadData();
  };

  const handleDeleteRelative = async (personId: string, relationshipId: string) => {
    if (!unitOfWork) return;
    if (!confirm('Haluatko varmasti poistaa tämän sukulaisen?')) return;

    await unitOfWork.relationships.delete(relationshipId);
    await unitOfWork.persons.delete(personId);
    await loadData();
  };

  const handleAddAsset = async (data: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!unitOfWork) throw new Error('Database not ready');

    await unitOfWork.assets.create(data);
    setShowAssetForm(false);
    await loadData();
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!unitOfWork) return;
    if (!confirm('Haluatko varmasti poistaa tämän omaisuuden?')) return;

    await unitOfWork.assets.delete(assetId);
    await loadData();
  };

  const handleCalculate = async () => {
    if (!unitOfWork) return;

    setIsCalculating(true);
    setError(null);

    try {
      const calculator = createInheritanceCalculator(unitOfWork);
      const result = await calculator.calculate(caseId);
      setCalculation(result);

      // Update case status
      await unitOfWork.cases.update(caseId, { status: 'calculated' });
      setInheritanceCase((prev) => prev ? { ...prev, status: 'calculated' } : null);

      setActiveTab('calculation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Laskenta epäonnistui');
    } finally {
      setIsCalculating(false);
    }
  };

  if (dbLoading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Ladataan...</span>
      </div>
    );
  }

  if (dbError || error) {
    return (
      <div className="alert alert-error">
        <strong>Virhe:</strong> {dbError?.message || error}
        <div style={{ marginTop: '1rem' }}>
          <Link href="/cases" className="btn btn-secondary">
            Takaisin tapauksiin
          </Link>
        </div>
      </div>
    );
  }

  if (!inheritanceCase || !deceased) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <span>Ladataan tapausta...</span>
      </div>
    );
  }

  const totalAssets = assets.filter(a => a.type !== 'debt').reduce((sum, a) => sum + a.value, 0);
  const totalDebts = assets.filter(a => a.type === 'debt').reduce((sum, a) => sum + Math.abs(a.value), 0);
  const netEstate = totalAssets - totalDebts;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <Link href="/cases" style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
            ← Takaisin tapauksiin
          </Link>
          <h1 className="page-title" style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
            {inheritanceCase.name}
          </h1>
          <p style={{ color: 'var(--secondary)' }}>
            Vainaja: {deceased.firstName} {deceased.lastName} •{' '}
            Kuolinpäivä: {new Date(inheritanceCase.dateOfDeath).toLocaleDateString('fi-FI')}
          </p>
        </div>
        <span className={`badge badge-${inheritanceCase.status === 'calculated' ? 'success' : 'warning'}`}>
          {inheritanceCase.status === 'calculated' ? 'Laskettu' : inheritanceCase.status === 'finalized' ? 'Valmis' : 'Luonnos'}
        </span>
      </div>

      {/* Summary Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="grid-3">
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>Varallisuus</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--success)' }}>
              {formatCurrency(totalAssets)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>Velat</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--error)' }}>
              {formatCurrency(totalDebts)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>Jaettava jäämistö</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--primary)' }}>
              {formatCurrency(netEstate)}
            </div>
          </div>
        </div>
        <div style={{ marginTop: '1rem', textAlign: 'right' }}>
          <button
            onClick={handleCalculate}
            className="btn btn-primary"
            disabled={isCalculating || relatives.length === 0}
          >
            {isCalculating ? 'Lasketaan...' : 'Laske perinnönjako'}
          </button>
          {relatives.length === 0 && (
            <p className="form-help" style={{ marginTop: '0.5rem' }}>
              Lisää vähintään yksi sukulainen ennen laskentaa.
            </p>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'relatives' ? 'active' : ''}`}
          onClick={() => setActiveTab('relatives')}
        >
          Perilliset ({relatives.length})
        </button>
        <button
          className={`tab ${activeTab === 'assets' ? 'active' : ''}`}
          onClick={() => setActiveTab('assets')}
        >
          Omaisuus ({assets.length})
        </button>
        <button
          className={`tab ${activeTab === 'calculation' ? 'active' : ''}`}
          onClick={() => setActiveTab('calculation')}
          disabled={!calculation}
        >
          Laskelma {calculation && '✓'}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'relatives' && (
        <div>
          {showRelativeForm ? (
            <div className="card">
              <h3 className="section-title">Lisää sukulainen</h3>
              <RelativeForm
                onSubmit={handleAddRelative}
                onCancel={() => setShowRelativeForm(false)}
              />
            </div>
          ) : (
            <button
              onClick={() => setShowRelativeForm(true)}
              className="btn btn-primary"
              style={{ marginBottom: '1rem' }}
            >
              + Lisää sukulainen
            </button>
          )}

          {relatives.length === 0 ? (
            <div className="empty-state">
              <h3>Ei vielä sukulaisia</h3>
              <p>Lisää vainajan perilliset aloittaaksesi perinnönjaon laskennan.</p>
            </div>
          ) : (
            <div className="family-tree">
              {relatives.map(({ person, relationship }) => (
                <div key={person.id} className="relative-card">
                  <div className="relative-info">
                    <div className="relative-name">
                      {person.firstName} {person.lastName}
                      {person.isDeceased && (
                        <span className="badge badge-warning" style={{ marginLeft: '0.5rem' }}>
                          Kuollut
                        </span>
                      )}
                    </div>
                    <div className="relative-type">
                      {relationshipLabels[relationship.relationshipType]}
                      {relationship.isAdopted && ' (adoptoitu)'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteRelative(person.id, relationship.id)}
                    className="btn btn-danger btn-small"
                  >
                    Poista
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'assets' && (
        <div>
          {showAssetForm ? (
            <div className="card">
              <h3 className="section-title">Lisää omaisuus</h3>
              <AssetForm
                caseId={caseId}
                onSubmit={handleAddAsset}
                onCancel={() => setShowAssetForm(false)}
              />
            </div>
          ) : (
            <button
              onClick={() => setShowAssetForm(true)}
              className="btn btn-primary"
              style={{ marginBottom: '1rem' }}
            >
              + Lisää omaisuus
            </button>
          )}

          {assets.length === 0 ? (
            <div className="empty-state">
              <h3>Ei vielä omaisuutta</h3>
              <p>Lisää vainajan omaisuus ja velat jäämistön laskemiseksi.</p>
            </div>
          ) : (
            <div className="card">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nimi</th>
                    <th>Tyyppi</th>
                    <th style={{ textAlign: 'right' }}>Arvo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <strong>{asset.name}</strong>
                        {asset.description && (
                          <div style={{ fontSize: '0.875rem', color: 'var(--secondary)' }}>
                            {asset.description}
                          </div>
                        )}
                      </td>
                      <td>{assetTypeLabels[asset.type]}</td>
                      <td style={{ textAlign: 'right', fontWeight: 500, color: asset.type === 'debt' ? 'var(--error)' : 'var(--success)' }}>
                        {asset.type === 'debt' ? '-' : ''}{formatCurrency(Math.abs(asset.value))}
                      </td>
                      <td>
                        <button
                          onClick={() => handleDeleteAsset(asset.id)}
                          className="btn btn-danger btn-small"
                        >
                          Poista
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}><strong>Varallisuus yhteensä</strong></td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--success)' }}>
                      {formatCurrency(totalAssets)}
                    </td>
                    <td></td>
                  </tr>
                  <tr>
                    <td colSpan={2}><strong>Velat yhteensä</strong></td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--error)' }}>
                      -{formatCurrency(totalDebts)}
                    </td>
                    <td></td>
                  </tr>
                  <tr style={{ background: 'var(--card-bg)' }}>
                    <td colSpan={2}><strong>Jaettava jäämistö</strong></td>
                    <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1.125rem', color: 'var(--primary)' }}>
                      {formatCurrency(netEstate)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'calculation' && (
        <div>
          {calculation ? (
            <CalculationResults calculation={calculation} />
          ) : (
            <div className="empty-state">
              <h3>Laskelmaa ei ole vielä tehty</h3>
              <p>Lisää perilliset ja omaisuus, ja klikkaa sitten &quot;Laske perinnönjako&quot;.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
