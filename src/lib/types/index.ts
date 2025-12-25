// Core types for the Finnish Inheritance Calculator (Perintölaskuri)
// Based on Finnish Inheritance Code (Perintökaari)

export type PersonId = string;
export type CaseId = string;
export type AssetId = string;

/**
 * Relationship types in Finnish inheritance law
 * The order matters for inheritance calculation (parentela system)
 */
export enum RelationshipType {
  // First Parentela - Direct descendants
  CHILD = 'child',
  GRANDCHILD = 'grandchild',
  GREAT_GRANDCHILD = 'great_grandchild',

  // Spouse (special position)
  SPOUSE = 'spouse',

  // Second Parentela - Parents and their descendants
  PARENT = 'parent',
  SIBLING = 'sibling',
  NIECE_NEPHEW = 'niece_nephew',

  // Third Parentela - Grandparents and their descendants
  GRANDPARENT = 'grandparent',
  AUNT_UNCLE = 'aunt_uncle',
  // Note: Cousins do NOT inherit in Finnish law

  // Other
  ADOPTED_CHILD = 'adopted_child',
  STEP_CHILD = 'step_child', // No inheritance rights unless adopted
}

/**
 * Marital status affects inheritance rights
 */
export enum MaritalStatus {
  SINGLE = 'single',
  MARRIED = 'married',
  DIVORCED = 'divorced',
  WIDOWED = 'widowed',
  REGISTERED_PARTNERSHIP = 'registered_partnership', // Same rights as marriage
}

/**
 * Asset types for estate calculation
 */
export enum AssetType {
  REAL_ESTATE = 'real_estate',
  BANK_ACCOUNT = 'bank_account',
  INVESTMENT = 'investment',
  VEHICLE = 'vehicle',
  VALUABLE_ITEM = 'valuable_item',
  INSURANCE = 'insurance',
  PENSION = 'pension',
  DEBT = 'debt', // Negative value
  OTHER = 'other',
}

/**
 * Person entity - can be deceased or heir
 */
export interface Person {
  id: PersonId;
  firstName: string;
  lastName: string;
  dateOfBirth?: string; // ISO date string
  dateOfDeath?: string; // ISO date string (if deceased)
  isDeceased: boolean;
  maritalStatus: MaritalStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Relationship between two persons
 * Used to build the family tree
 */
export interface Relationship {
  id: string;
  personId: PersonId; // The relative
  relatedToId: PersonId; // The person they are related to (usually the deceased)
  relationshipType: RelationshipType;
  isAdopted: boolean;
  // For representation: if this person is deceased, their share goes to their children
  createdAt: string;
}

/**
 * An asset in the estate
 */
export interface Asset {
  id: AssetId;
  caseId: CaseId;
  name: string;
  description?: string;
  type: AssetType;
  value: number; // In euros, negative for debts
  createdAt: string;
  updatedAt: string;
}

/**
 * A will (testamentti) that may modify inheritance distribution
 */
export interface Will {
  id: string;
  caseId: CaseId;
  hasWill: boolean;
  bequests: Bequest[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * A specific bequest in a will
 */
export interface Bequest {
  id: string;
  beneficiaryId?: PersonId; // Can be a relative or external person
  beneficiaryName?: string; // For non-relatives
  amount?: number; // Specific amount
  percentage?: number; // Or percentage of estate
  assetId?: AssetId; // Or specific asset
  description?: string;
}

/**
 * An inheritance case - the main entity
 */
export interface InheritanceCase {
  id: CaseId;
  name: string; // Case name/description
  deceasedId: PersonId; // The deceased person
  dateOfDeath: string; // ISO date
  status: 'draft' | 'calculated' | 'finalized';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Result of inheritance calculation for one heir
 */
export interface InheritanceShare {
  personId: PersonId;
  person: Person;
  relationshipType: RelationshipType;
  // Legal share calculations
  statutoryShare: number; // What they would get by law (without will)
  statutoryPercentage: number;
  // Forced share (lakiosa) - cannot be taken away
  forcedShare: number; // 50% of statutory share for children
  forcedSharePercentage: number;
  // Final share (considering will)
  finalShare: number;
  finalPercentage: number;
  // Explanation
  explanation: string;
  // Was this through representation (sijaantulo)?
  throughRepresentation: boolean;
  representingDeceased?: PersonId; // If inheriting in place of a deceased ancestor
}

/**
 * Full calculation result
 */
export interface InheritanceCalculation {
  id: string;
  caseId: CaseId;
  calculatedAt: string;
  // Estate value
  totalAssets: number;
  totalDebts: number;
  netEstate: number;
  // Spouse's share (if applicable)
  spouseShare?: {
    personId: PersonId;
    hasRightToRemain: boolean; // Right to remain in shared home
    share: number;
    percentage: number;
    explanation: string;
  };
  // All heir shares
  shares: InheritanceShare[];
  // Any remaining (goes to state if no heirs)
  remainder: number;
  goesToState: boolean;
  // Detailed breakdown
  notes: string[];
  warnings: string[];
}

/**
 * Family tree node for visualization
 */
export interface FamilyTreeNode {
  person: Person;
  relationship?: RelationshipType;
  children: FamilyTreeNode[];
  isDeceased: boolean;
  inheritanceShare?: number;
}

/**
 * Database schema version for migrations
 */
export interface DbMetadata {
  version: number;
  lastUpdated: string;
}

// Validation schemas using Zod could be added here
