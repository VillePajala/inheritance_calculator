// Repository interfaces - allows swapping backend implementations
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
} from '../types';

/**
 * Generic repository interface
 */
export interface Repository<T, ID = string> {
  findById(id: ID): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T>;
  update(id: ID, entity: Partial<T>): Promise<T>;
  delete(id: ID): Promise<void>;
}

/**
 * Person repository interface
 */
export interface IPersonRepository extends Repository<Person, PersonId> {
  findByName(firstName: string, lastName: string): Promise<Person[]>;
  findDeceased(): Promise<Person[]>;
  findLiving(): Promise<Person[]>;
}

/**
 * Relationship repository interface
 */
export interface IRelationshipRepository {
  findById(id: string): Promise<Relationship | null>;
  findByPersonId(personId: PersonId): Promise<Relationship[]>;
  findByRelatedToId(relatedToId: PersonId): Promise<Relationship[]>;
  findRelatives(personId: PersonId): Promise<Array<{ relationship: Relationship; person: Person }>>;
  create(relationship: Omit<Relationship, 'id' | 'createdAt'>): Promise<Relationship>;
  update(id: string, relationship: Partial<Relationship>): Promise<Relationship>;
  delete(id: string): Promise<void>;
  deleteByPersonId(personId: PersonId): Promise<void>;
}

/**
 * Asset repository interface
 */
export interface IAssetRepository extends Repository<Asset, AssetId> {
  findByCaseId(caseId: CaseId): Promise<Asset[]>;
  getTotalValue(caseId: CaseId): Promise<number>;
  getTotalDebts(caseId: CaseId): Promise<number>;
}

/**
 * Will repository interface
 */
export interface IWillRepository {
  findByCaseId(caseId: CaseId): Promise<Will | null>;
  create(will: Omit<Will, 'id' | 'createdAt' | 'updatedAt'>): Promise<Will>;
  update(caseId: CaseId, will: Partial<Will>): Promise<Will>;
  delete(caseId: CaseId): Promise<void>;
}

/**
 * Inheritance case repository interface
 */
export interface ICaseRepository extends Repository<InheritanceCase, CaseId> {
  findByDeceasedId(deceasedId: PersonId): Promise<InheritanceCase[]>;
  findByStatus(status: InheritanceCase['status']): Promise<InheritanceCase[]>;
}

/**
 * Calculation result repository interface
 */
export interface ICalculationRepository {
  findByCaseId(caseId: CaseId): Promise<InheritanceCalculation | null>;
  findAllByCaseId(caseId: CaseId): Promise<InheritanceCalculation[]>;
  save(calculation: InheritanceCalculation): Promise<InheritanceCalculation>;
  delete(id: string): Promise<void>;
  deleteByCaseId(caseId: CaseId): Promise<void>;
}

/**
 * Unit of Work pattern - manages transactions across repositories
 */
export interface IUnitOfWork {
  persons: IPersonRepository;
  relationships: IRelationshipRepository;
  assets: IAssetRepository;
  wills: IWillRepository;
  cases: ICaseRepository;
  calculations: ICalculationRepository;

  // Transaction management
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

/**
 * Data layer interface - main entry point
 */
export interface IDataLayer {
  initialize(): Promise<void>;
  getUnitOfWork(): IUnitOfWork;
  close(): Promise<void>;
  clear(): Promise<void>; // Clear all data (for testing)
}
