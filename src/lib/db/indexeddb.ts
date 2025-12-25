// IndexedDB implementation using idb library
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { v4 as uuidv4 } from 'uuid';
import type {
  Person,
  PersonId,
  Relationship,
  Asset,
  AssetId,
  Will,
  InheritanceCase,
  CaseId,
  InheritanceCalculation,
  AssetType,
} from '../types';
import type {
  IDataLayer,
  IUnitOfWork,
  IPersonRepository,
  IRelationshipRepository,
  IAssetRepository,
  IWillRepository,
  ICaseRepository,
  ICalculationRepository,
} from '../repositories/interfaces';

const DB_NAME = 'perintolaskuri';
const DB_VERSION = 1;

interface PerintolaskuriDB extends DBSchema {
  persons: {
    key: PersonId;
    value: Person;
    indexes: {
      'by-name': [string, string];
      'by-deceased': string;
    };
  };
  relationships: {
    key: string;
    value: Relationship;
    indexes: {
      'by-person': PersonId;
      'by-related-to': PersonId;
    };
  };
  assets: {
    key: AssetId;
    value: Asset;
    indexes: {
      'by-case': CaseId;
    };
  };
  wills: {
    key: string;
    value: Will;
    indexes: {
      'by-case': CaseId;
    };
  };
  cases: {
    key: CaseId;
    value: InheritanceCase;
    indexes: {
      'by-deceased': PersonId;
      'by-status': string;
    };
  };
  calculations: {
    key: string;
    value: InheritanceCalculation;
    indexes: {
      'by-case': CaseId;
    };
  };
}

type DbType = IDBPDatabase<PerintolaskuriDB>;

// Person Repository Implementation
class IndexedDBPersonRepository implements IPersonRepository {
  constructor(private db: DbType) {}

  async findById(id: PersonId): Promise<Person | null> {
    return (await this.db.get('persons', id)) ?? null;
  }

  async findAll(): Promise<Person[]> {
    return this.db.getAll('persons');
  }

  async findByName(firstName: string, lastName: string): Promise<Person[]> {
    return this.db.getAllFromIndex('persons', 'by-name', [firstName, lastName]);
  }

  async findDeceased(): Promise<Person[]> {
    return this.db.getAllFromIndex('persons', 'by-deceased', 'true');
  }

  async findLiving(): Promise<Person[]> {
    return this.db.getAllFromIndex('persons', 'by-deceased', 'false');
  }

  async create(data: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>): Promise<Person> {
    const now = new Date().toISOString();
    const person: Person = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.put('persons', person);
    return person;
  }

  async update(id: PersonId, data: Partial<Person>): Promise<Person> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Person with id ${id} not found`);
    }
    const updated: Person = {
      ...existing,
      ...data,
      id, // Ensure id cannot be changed
      updatedAt: new Date().toISOString(),
    };
    await this.db.put('persons', updated);
    return updated;
  }

  async delete(id: PersonId): Promise<void> {
    await this.db.delete('persons', id);
  }
}

// Relationship Repository Implementation
class IndexedDBRelationshipRepository implements IRelationshipRepository {
  constructor(private db: DbType, private personRepo: IPersonRepository) {}

  async findById(id: string): Promise<Relationship | null> {
    return (await this.db.get('relationships', id)) ?? null;
  }

  async findByPersonId(personId: PersonId): Promise<Relationship[]> {
    return this.db.getAllFromIndex('relationships', 'by-person', personId);
  }

  async findByRelatedToId(relatedToId: PersonId): Promise<Relationship[]> {
    return this.db.getAllFromIndex('relationships', 'by-related-to', relatedToId);
  }

  async findRelatives(personId: PersonId): Promise<Array<{ relationship: Relationship; person: Person }>> {
    const relationships = await this.findByRelatedToId(personId);
    const results: Array<{ relationship: Relationship; person: Person }> = [];

    for (const rel of relationships) {
      const person = await this.personRepo.findById(rel.personId);
      if (person) {
        results.push({ relationship: rel, person });
      }
    }

    return results;
  }

  async create(data: Omit<Relationship, 'id' | 'createdAt'>): Promise<Relationship> {
    const relationship: Relationship = {
      ...data,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };
    await this.db.put('relationships', relationship);
    return relationship;
  }

  async update(id: string, data: Partial<Relationship>): Promise<Relationship> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Relationship with id ${id} not found`);
    }
    const updated: Relationship = {
      ...existing,
      ...data,
      id,
    };
    await this.db.put('relationships', updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete('relationships', id);
  }

  async deleteByPersonId(personId: PersonId): Promise<void> {
    const relationships = await this.findByPersonId(personId);
    const tx = this.db.transaction('relationships', 'readwrite');
    for (const rel of relationships) {
      await tx.store.delete(rel.id);
    }
    await tx.done;
  }
}

// Asset Repository Implementation
class IndexedDBAssetRepository implements IAssetRepository {
  constructor(private db: DbType) {}

  async findById(id: AssetId): Promise<Asset | null> {
    return (await this.db.get('assets', id)) ?? null;
  }

  async findAll(): Promise<Asset[]> {
    return this.db.getAll('assets');
  }

  async findByCaseId(caseId: CaseId): Promise<Asset[]> {
    return this.db.getAllFromIndex('assets', 'by-case', caseId);
  }

  async getTotalValue(caseId: CaseId): Promise<number> {
    const assets = await this.findByCaseId(caseId);
    return assets
      .filter((a) => a.type !== 'debt' as AssetType)
      .reduce((sum, a) => sum + a.value, 0);
  }

  async getTotalDebts(caseId: CaseId): Promise<number> {
    const assets = await this.findByCaseId(caseId);
    return Math.abs(
      assets
        .filter((a) => a.type === 'debt' as AssetType)
        .reduce((sum, a) => sum + a.value, 0)
    );
  }

  async create(data: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Promise<Asset> {
    const now = new Date().toISOString();
    const asset: Asset = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.put('assets', asset);
    return asset;
  }

  async update(id: AssetId, data: Partial<Asset>): Promise<Asset> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Asset with id ${id} not found`);
    }
    const updated: Asset = {
      ...existing,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.db.put('assets', updated);
    return updated;
  }

  async delete(id: AssetId): Promise<void> {
    await this.db.delete('assets', id);
  }
}

// Will Repository Implementation
class IndexedDBWillRepository implements IWillRepository {
  constructor(private db: DbType) {}

  async findByCaseId(caseId: CaseId): Promise<Will | null> {
    const wills = await this.db.getAllFromIndex('wills', 'by-case', caseId);
    return wills[0] ?? null;
  }

  async create(data: Omit<Will, 'id' | 'createdAt' | 'updatedAt'>): Promise<Will> {
    const now = new Date().toISOString();
    const will: Will = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.put('wills', will);
    return will;
  }

  async update(caseId: CaseId, data: Partial<Will>): Promise<Will> {
    const existing = await this.findByCaseId(caseId);
    if (!existing) {
      throw new Error(`Will for case ${caseId} not found`);
    }
    const updated: Will = {
      ...existing,
      ...data,
      updatedAt: new Date().toISOString(),
    };
    await this.db.put('wills', updated);
    return updated;
  }

  async delete(caseId: CaseId): Promise<void> {
    const will = await this.findByCaseId(caseId);
    if (will) {
      await this.db.delete('wills', will.id);
    }
  }
}

// Case Repository Implementation
class IndexedDBCaseRepository implements ICaseRepository {
  constructor(private db: DbType) {}

  async findById(id: CaseId): Promise<InheritanceCase | null> {
    return (await this.db.get('cases', id)) ?? null;
  }

  async findAll(): Promise<InheritanceCase[]> {
    return this.db.getAll('cases');
  }

  async findByDeceasedId(deceasedId: PersonId): Promise<InheritanceCase[]> {
    return this.db.getAllFromIndex('cases', 'by-deceased', deceasedId);
  }

  async findByStatus(status: InheritanceCase['status']): Promise<InheritanceCase[]> {
    return this.db.getAllFromIndex('cases', 'by-status', status);
  }

  async create(data: Omit<InheritanceCase, 'id' | 'createdAt' | 'updatedAt'>): Promise<InheritanceCase> {
    const now = new Date().toISOString();
    const inheritanceCase: InheritanceCase = {
      ...data,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    };
    await this.db.put('cases', inheritanceCase);
    return inheritanceCase;
  }

  async update(id: CaseId, data: Partial<InheritanceCase>): Promise<InheritanceCase> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Case with id ${id} not found`);
    }
    const updated: InheritanceCase = {
      ...existing,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.db.put('cases', updated);
    return updated;
  }

  async delete(id: CaseId): Promise<void> {
    await this.db.delete('cases', id);
  }
}

// Calculation Repository Implementation
class IndexedDBCalculationRepository implements ICalculationRepository {
  constructor(private db: DbType) {}

  async findByCaseId(caseId: CaseId): Promise<InheritanceCalculation | null> {
    const calculations = await this.db.getAllFromIndex('calculations', 'by-case', caseId);
    // Return the most recent calculation
    if (calculations.length === 0) return null;
    return calculations.sort((a, b) =>
      new Date(b.calculatedAt).getTime() - new Date(a.calculatedAt).getTime()
    )[0];
  }

  async findAllByCaseId(caseId: CaseId): Promise<InheritanceCalculation[]> {
    return this.db.getAllFromIndex('calculations', 'by-case', caseId);
  }

  async save(calculation: InheritanceCalculation): Promise<InheritanceCalculation> {
    await this.db.put('calculations', calculation);
    return calculation;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete('calculations', id);
  }

  async deleteByCaseId(caseId: CaseId): Promise<void> {
    const calculations = await this.findAllByCaseId(caseId);
    const tx = this.db.transaction('calculations', 'readwrite');
    for (const calc of calculations) {
      await tx.store.delete(calc.id);
    }
    await tx.done;
  }
}

// Unit of Work Implementation
class IndexedDBUnitOfWork implements IUnitOfWork {
  public persons: IPersonRepository;
  public relationships: IRelationshipRepository;
  public assets: IAssetRepository;
  public wills: IWillRepository;
  public cases: ICaseRepository;
  public calculations: ICalculationRepository;

  constructor(private db: DbType) {
    this.persons = new IndexedDBPersonRepository(db);
    this.relationships = new IndexedDBRelationshipRepository(db, this.persons);
    this.assets = new IndexedDBAssetRepository(db);
    this.wills = new IndexedDBWillRepository(db);
    this.cases = new IndexedDBCaseRepository(db);
    this.calculations = new IndexedDBCalculationRepository(db);
  }

  async beginTransaction(): Promise<void> {
    // IndexedDB handles transactions automatically per operation
    // For more complex scenarios, we could implement explicit transaction handling
  }

  async commit(): Promise<void> {
    // IndexedDB auto-commits
  }

  async rollback(): Promise<void> {
    // IndexedDB doesn't support explicit rollback after commit
    // Would need to implement undo logic if needed
  }
}

// Data Layer Implementation
export class IndexedDBDataLayer implements IDataLayer {
  private db: DbType | null = null;
  private unitOfWork: IUnitOfWork | null = null;

  async initialize(): Promise<void> {
    this.db = await openDB<PerintolaskuriDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Create persons store
        if (!db.objectStoreNames.contains('persons')) {
          const personStore = db.createObjectStore('persons', { keyPath: 'id' });
          personStore.createIndex('by-name', ['firstName', 'lastName']);
          personStore.createIndex('by-deceased', 'isDeceased');
        }

        // Create relationships store
        if (!db.objectStoreNames.contains('relationships')) {
          const relStore = db.createObjectStore('relationships', { keyPath: 'id' });
          relStore.createIndex('by-person', 'personId');
          relStore.createIndex('by-related-to', 'relatedToId');
        }

        // Create assets store
        if (!db.objectStoreNames.contains('assets')) {
          const assetStore = db.createObjectStore('assets', { keyPath: 'id' });
          assetStore.createIndex('by-case', 'caseId');
        }

        // Create wills store
        if (!db.objectStoreNames.contains('wills')) {
          const willStore = db.createObjectStore('wills', { keyPath: 'id' });
          willStore.createIndex('by-case', 'caseId');
        }

        // Create cases store
        if (!db.objectStoreNames.contains('cases')) {
          const caseStore = db.createObjectStore('cases', { keyPath: 'id' });
          caseStore.createIndex('by-deceased', 'deceasedId');
          caseStore.createIndex('by-status', 'status');
        }

        // Create calculations store
        if (!db.objectStoreNames.contains('calculations')) {
          const calcStore = db.createObjectStore('calculations', { keyPath: 'id' });
          calcStore.createIndex('by-case', 'caseId');
        }
      },
    });

    this.unitOfWork = new IndexedDBUnitOfWork(this.db);
  }

  getUnitOfWork(): IUnitOfWork {
    if (!this.unitOfWork) {
      throw new Error('Data layer not initialized. Call initialize() first.');
    }
    return this.unitOfWork;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.unitOfWork = null;
    }
  }

  async clear(): Promise<void> {
    if (!this.db) {
      throw new Error('Data layer not initialized');
    }

    const storeNames: Array<keyof PerintolaskuriDB> = [
      'persons',
      'relationships',
      'assets',
      'wills',
      'cases',
      'calculations',
    ];

    for (const storeName of storeNames) {
      await this.db.clear(storeName);
    }
  }
}

// Singleton instance
let dataLayerInstance: IndexedDBDataLayer | null = null;

export async function getDataLayer(): Promise<IDataLayer> {
  if (!dataLayerInstance) {
    dataLayerInstance = new IndexedDBDataLayer();
    await dataLayerInstance.initialize();
  }
  return dataLayerInstance;
}
