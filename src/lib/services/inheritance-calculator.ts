/**
 * Finnish Inheritance Law Calculator (Perintölaskuri)
 *
 * Implements the Finnish Inheritance Code (Perintökaari 40/1965)
 *
 * KEY PRINCIPLES OF FINNISH INHERITANCE LAW:
 *
 * 1. PARENTELA SYSTEM (Parenteelijärjestelmä)
 *    Heirs are organized into groups (parentelas) in order of priority:
 *    - First Parentela: Children and their descendants (rintaperilliset)
 *    - Second Parentela: Parents, then siblings and their descendants
 *    - Third Parentela: Grandparents, then aunts/uncles
 *    NOTE: Cousins (serkut) do NOT inherit in Finland
 *
 * 2. REPRESENTATION (Sijaantulo-oikeus)
 *    If an heir has died before the deceased, their share goes to their children
 *
 * 3. SPOUSE'S RIGHTS (Lesken oikeudet)
 *    - If no children: Spouse inherits everything
 *    - If children exist: Spouse has right to remain in shared home (lesken suoja)
 *    - Spouse's inheritance can be claimed back by deceased's parents after spouse dies
 *
 * 4. FORCED SHARE (Lakiosa)
 *    - Direct descendants are entitled to 50% of their statutory share
 *    - Cannot be taken away by will
 *    - Must be claimed within 6 months of will opening
 *
 * 5. IF NO HEIRS
 *    - Estate goes to the Finnish State (valtio)
 */

import { v4 as uuidv4 } from 'uuid';
import type {
  Person,
  PersonId,
  Relationship,
  RelationshipType,
  InheritanceCase,
  InheritanceCalculation,
  InheritanceShare,
  CaseId,
  MaritalStatus,
} from '../types';
import type { IUnitOfWork } from '../repositories/interfaces';

interface RelativeWithRelationship {
  person: Person;
  relationship: Relationship;
}

interface HeirGroup {
  parentela: number;
  heirs: RelativeWithRelationship[];
  shares: Map<PersonId, number>; // Percentage share
}

export class FinnishInheritanceCalculator {
  constructor(private unitOfWork: IUnitOfWork) {}

  /**
   * Calculate inheritance distribution for a case
   */
  async calculate(caseId: CaseId): Promise<InheritanceCalculation> {
    const inheritanceCase = await this.unitOfWork.cases.findById(caseId);
    if (!inheritanceCase) {
      throw new Error(`Case ${caseId} not found`);
    }

    const deceased = await this.unitOfWork.persons.findById(inheritanceCase.deceasedId);
    if (!deceased) {
      throw new Error('Deceased person not found');
    }

    // Get all relatives of the deceased
    const relativesData = await this.unitOfWork.relationships.findRelatives(deceased.id);
    const relatives: RelativeWithRelationship[] = relativesData.map(r => ({
      person: r.person,
      relationship: r.relationship,
    }));

    // Get estate value
    const totalAssets = await this.unitOfWork.assets.getTotalValue(caseId);
    const totalDebts = await this.unitOfWork.assets.getTotalDebts(caseId);
    const netEstate = totalAssets - totalDebts;

    // Get will if exists
    const will = await this.unitOfWork.wills.findByCaseId(caseId);

    // Find spouse
    const spouse = relatives.find(
      r => r.relationship.relationshipType === RelationshipType.SPOUSE
    );

    // Calculate inheritance
    const result = this.calculateDistribution(
      deceased,
      relatives,
      netEstate,
      spouse,
      will !== null
    );

    // Create calculation record
    const calculation: InheritanceCalculation = {
      id: uuidv4(),
      caseId,
      calculatedAt: new Date().toISOString(),
      totalAssets,
      totalDebts,
      netEstate,
      spouseShare: result.spouseShare,
      shares: result.shares,
      remainder: result.remainder,
      goesToState: result.goesToState,
      notes: result.notes,
      warnings: result.warnings,
    };

    // Save and return
    await this.unitOfWork.calculations.save(calculation);
    return calculation;
  }

  /**
   * Core distribution calculation
   */
  private calculateDistribution(
    deceased: Person,
    relatives: RelativeWithRelationship[],
    netEstate: number,
    spouse: RelativeWithRelationship | undefined,
    hasWill: boolean
  ): {
    spouseShare?: InheritanceCalculation['spouseShare'];
    shares: InheritanceShare[];
    remainder: number;
    goesToState: boolean;
    notes: string[];
    warnings: string[];
  } {
    const notes: string[] = [];
    const warnings: string[] = [];
    const shares: InheritanceShare[] = [];
    let remainingEstate = netEstate;

    // Group relatives by parentela
    const firstParentela = this.getFirstParentela(relatives);
    const secondParentela = this.getSecondParentela(relatives);
    const thirdParentela = this.getThirdParentela(relatives);

    let spouseShare: InheritanceCalculation['spouseShare'] | undefined;

    // CASE 1: There are children (first parentela)
    if (firstParentela.length > 0) {
      notes.push('Ensimmäinen parenteeli (rintaperilliset) perii. / First parentela (direct descendants) inherits.');

      // Spouse does not inherit but has protection rights
      if (spouse && !spouse.person.isDeceased) {
        spouseShare = {
          personId: spouse.person.id,
          hasRightToRemain: true,
          share: 0,
          percentage: 0,
          explanation: 'Leskellä on oikeus hallita jäämistöä jakamattomana (lesken suoja). Leski ei kuitenkaan peri, jos on rintaperillisiä. / Surviving spouse has right to possess undivided estate but does not inherit when there are direct descendants.',
        };
        notes.push('Leskellä on oikeus pitää hallinnassaan puolisoiden yhteinen koti. / Surviving spouse has right to remain in shared home.');
      }

      // Calculate children's shares with representation
      const childShares = this.calculateFirstParentelaShares(relatives, netEstate);
      for (const [personId, shareData] of childShares) {
        const person = relatives.find(r => r.person.id === personId)?.person;
        if (person) {
          const share: InheritanceShare = {
            personId,
            person,
            relationshipType: shareData.relationshipType,
            statutoryShare: shareData.amount,
            statutoryPercentage: shareData.percentage,
            forcedShare: shareData.amount / 2, // Lakiosa is 50% of statutory
            forcedSharePercentage: shareData.percentage / 2,
            finalShare: shareData.amount,
            finalPercentage: shareData.percentage,
            explanation: shareData.explanation,
            throughRepresentation: shareData.throughRepresentation,
            representingDeceased: shareData.representingDeceased,
          };
          shares.push(share);
          remainingEstate -= shareData.amount;
        }
      }

      if (hasWill) {
        warnings.push('Testamentti on olemassa. Lakiosaa (50% lakimääräisestä osasta) ei voida testamentilla poistaa. / Will exists. Forced share (50% of statutory share) cannot be overridden by will.');
      }
    }
    // CASE 2: No children, but spouse exists
    else if (spouse && !spouse.person.isDeceased) {
      notes.push('Ei rintaperillisiä. Leski perii koko omaisuuden. / No direct descendants. Surviving spouse inherits entire estate.');

      spouseShare = {
        personId: spouse.person.id,
        hasRightToRemain: true,
        share: netEstate,
        percentage: 100,
        explanation: 'Leski perii kaiken, koska vainajalla ei ollut rintaperillisiä. Vainajan vanhemmat voivat periä lesken kuoltua (toissijainen perimysoikeus). / Spouse inherits everything as there are no direct descendants. Deceased\'s parents may inherit after spouse\'s death (secondary inheritance right).',
      };

      remainingEstate = 0;

      // Note about secondary inheritance
      const parents = relatives.filter(r =>
        r.relationship.relationshipType === RelationshipType.PARENT &&
        !r.person.isDeceased
      );
      if (parents.length > 0) {
        notes.push('Vainajan vanhemmilla on toissijainen perimysoikeus lesken kuoltua. / Deceased\'s parents have secondary inheritance right after spouse dies.');
      }
    }
    // CASE 3: No children and no spouse - second parentela
    else if (secondParentela.length > 0) {
      notes.push('Ei rintaperillisiä eikä leskeä. Toinen parenteeli perii. / No direct descendants or spouse. Second parentela inherits.');

      const parentelaShares = this.calculateSecondParentelaShares(relatives, netEstate);
      for (const [personId, shareData] of parentelaShares) {
        const person = relatives.find(r => r.person.id === personId)?.person;
        if (person) {
          const share: InheritanceShare = {
            personId,
            person,
            relationshipType: shareData.relationshipType,
            statutoryShare: shareData.amount,
            statutoryPercentage: shareData.percentage,
            forcedShare: 0, // No lakiosa for second parentela
            forcedSharePercentage: 0,
            finalShare: shareData.amount,
            finalPercentage: shareData.percentage,
            explanation: shareData.explanation,
            throughRepresentation: shareData.throughRepresentation,
            representingDeceased: shareData.representingDeceased,
          };
          shares.push(share);
          remainingEstate -= shareData.amount;
        }
      }
    }
    // CASE 4: No first or second parentela - third parentela
    else if (thirdParentela.length > 0) {
      notes.push('Ei rintaperillisiä, leskeä, vanhempia tai sisaruksia. Kolmas parenteeli perii. / No direct descendants, spouse, parents or siblings. Third parentela inherits.');
      warnings.push('HUOM: Serkut eivät peri Suomen lain mukaan! / NOTE: Cousins do NOT inherit under Finnish law!');

      const parentelaShares = this.calculateThirdParentelaShares(relatives, netEstate);
      for (const [personId, shareData] of parentelaShares) {
        const person = relatives.find(r => r.person.id === personId)?.person;
        if (person) {
          const share: InheritanceShare = {
            personId,
            person,
            relationshipType: shareData.relationshipType,
            statutoryShare: shareData.amount,
            statutoryPercentage: shareData.percentage,
            forcedShare: 0,
            forcedSharePercentage: 0,
            finalShare: shareData.amount,
            finalPercentage: shareData.percentage,
            explanation: shareData.explanation,
            throughRepresentation: shareData.throughRepresentation,
            representingDeceased: shareData.representingDeceased,
          };
          shares.push(share);
          remainingEstate -= shareData.amount;
        }
      }
    }

    // CASE 5: No heirs at all
    const goesToState = shares.length === 0 && !spouseShare;
    if (goesToState) {
      notes.push('Ei perillisiä. Omaisuus menee valtiolle. / No heirs. Estate goes to the state.');
      remainingEstate = 0;
    }

    return {
      spouseShare,
      shares,
      remainder: Math.max(0, remainingEstate),
      goesToState,
      notes,
      warnings,
    };
  }

  /**
   * Get first parentela (children and their descendants)
   */
  private getFirstParentela(relatives: RelativeWithRelationship[]): RelativeWithRelationship[] {
    const firstParentelaTypes = [
      RelationshipType.CHILD,
      RelationshipType.ADOPTED_CHILD,
      RelationshipType.GRANDCHILD,
      RelationshipType.GREAT_GRANDCHILD,
    ];
    return relatives.filter(r => firstParentelaTypes.includes(r.relationship.relationshipType));
  }

  /**
   * Get second parentela (parents and their descendants)
   */
  private getSecondParentela(relatives: RelativeWithRelationship[]): RelativeWithRelationship[] {
    const secondParentelaTypes = [
      RelationshipType.PARENT,
      RelationshipType.SIBLING,
      RelationshipType.NIECE_NEPHEW,
    ];
    return relatives.filter(r => secondParentelaTypes.includes(r.relationship.relationshipType));
  }

  /**
   * Get third parentela (grandparents and their descendants - but NOT cousins)
   */
  private getThirdParentela(relatives: RelativeWithRelationship[]): RelativeWithRelationship[] {
    const thirdParentelaTypes = [
      RelationshipType.GRANDPARENT,
      RelationshipType.AUNT_UNCLE,
      // Note: Cousins are NOT included - they don't inherit in Finland
    ];
    return relatives.filter(r => thirdParentelaTypes.includes(r.relationship.relationshipType));
  }

  /**
   * Calculate shares for first parentela with representation
   */
  private calculateFirstParentelaShares(
    relatives: RelativeWithRelationship[],
    netEstate: number
  ): Map<PersonId, {
    amount: number;
    percentage: number;
    relationshipType: RelationshipType;
    explanation: string;
    throughRepresentation: boolean;
    representingDeceased?: PersonId;
  }> {
    const shares = new Map<PersonId, {
      amount: number;
      percentage: number;
      relationshipType: RelationshipType;
      explanation: string;
      throughRepresentation: boolean;
      representingDeceased?: PersonId;
    }>();

    // Get direct children (including adopted)
    const children = relatives.filter(r =>
      (r.relationship.relationshipType === RelationshipType.CHILD ||
       r.relationship.relationshipType === RelationshipType.ADOPTED_CHILD)
    );

    // Get living children
    const livingChildren = children.filter(r => !r.person.isDeceased);

    // Get deceased children who have living descendants
    const deceasedChildren = children.filter(r => r.person.isDeceased);

    // Get grandchildren for representation
    const grandchildren = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.GRANDCHILD &&
      !r.person.isDeceased
    );

    // Count total "branches" - living children + deceased children with descendants
    // Each branch gets equal share
    let totalBranches = livingChildren.length;

    // TODO: For proper representation, we need parent-child relationships in the family tree
    // For now, we'll assume each grandchild represents a deceased child branch
    const branchesFromDeceased = Math.min(deceasedChildren.length, grandchildren.length > 0 ? deceasedChildren.length : 0);
    totalBranches += branchesFromDeceased;

    if (totalBranches === 0) {
      // Only grandchildren, no children - they all share equally
      if (grandchildren.length > 0) {
        const sharePerHeir = netEstate / grandchildren.length;
        const percentagePerHeir = 100 / grandchildren.length;

        for (const gc of grandchildren) {
          shares.set(gc.person.id, {
            amount: sharePerHeir,
            percentage: percentagePerHeir,
            relationshipType: RelationshipType.GRANDCHILD,
            explanation: `Lapsenlapsi perii sijaantulo-oikeudella. / Grandchild inherits by representation.`,
            throughRepresentation: true,
          });
        }
      }
      return shares;
    }

    const sharePerBranch = netEstate / totalBranches;
    const percentagePerBranch = 100 / totalBranches;

    // Living children get their direct share
    for (const child of livingChildren) {
      shares.set(child.person.id, {
        amount: sharePerBranch,
        percentage: percentagePerBranch,
        relationshipType: child.relationship.relationshipType,
        explanation: 'Rintaperillinen perii suoraan. / Direct descendant inherits directly.',
        throughRepresentation: false,
      });
    }

    // Grandchildren representing deceased children
    // This is simplified - in a full implementation, we'd track which grandchild belongs to which child
    if (grandchildren.length > 0 && deceasedChildren.length > 0) {
      const sharePerGrandchild = (sharePerBranch * branchesFromDeceased) / grandchildren.length;
      const percentagePerGrandchild = (percentagePerBranch * branchesFromDeceased) / grandchildren.length;

      for (const gc of grandchildren) {
        shares.set(gc.person.id, {
          amount: sharePerGrandchild,
          percentage: percentagePerGrandchild,
          relationshipType: RelationshipType.GRANDCHILD,
          explanation: 'Lapsenlapsi perii sijaantulo-oikeudella kuolleen vanhempansa osuuden. / Grandchild inherits deceased parent\'s share by representation.',
          throughRepresentation: true,
        });
      }
    }

    return shares;
  }

  /**
   * Calculate shares for second parentela
   */
  private calculateSecondParentelaShares(
    relatives: RelativeWithRelationship[],
    netEstate: number
  ): Map<PersonId, {
    amount: number;
    percentage: number;
    relationshipType: RelationshipType;
    explanation: string;
    throughRepresentation: boolean;
    representingDeceased?: PersonId;
  }> {
    const shares = new Map<PersonId, {
      amount: number;
      percentage: number;
      relationshipType: RelationshipType;
      explanation: string;
      throughRepresentation: boolean;
      representingDeceased?: PersonId;
    }>();

    // Parents first
    const parents = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.PARENT
    );
    const livingParents = parents.filter(r => !r.person.isDeceased);
    const deceasedParents = parents.filter(r => r.person.isDeceased);

    // Each parent gets 50% if alive
    if (livingParents.length === 2) {
      for (const parent of livingParents) {
        shares.set(parent.person.id, {
          amount: netEstate / 2,
          percentage: 50,
          relationshipType: RelationshipType.PARENT,
          explanation: 'Vanhempi perii puolet. / Parent inherits half.',
          throughRepresentation: false,
        });
      }
      return shares;
    }

    if (livingParents.length === 1) {
      // One living parent gets 50%, other 50% goes to siblings (or back to living parent)
      const livingParent = livingParents[0];

      const siblings = relatives.filter(r =>
        r.relationship.relationshipType === RelationshipType.SIBLING &&
        !r.person.isDeceased
      );

      if (siblings.length > 0) {
        // Living parent gets 50%
        shares.set(livingParent.person.id, {
          amount: netEstate / 2,
          percentage: 50,
          relationshipType: RelationshipType.PARENT,
          explanation: 'Elossa oleva vanhempi perii puolet. / Living parent inherits half.',
          throughRepresentation: false,
        });

        // Siblings share the other 50%
        const siblingShare = (netEstate / 2) / siblings.length;
        const siblingPercentage = 50 / siblings.length;
        for (const sibling of siblings) {
          shares.set(sibling.person.id, {
            amount: siblingShare,
            percentage: siblingPercentage,
            relationshipType: RelationshipType.SIBLING,
            explanation: 'Sisarus perii kuolleen vanhemman osuuden yhdessä muiden sisarusten kanssa. / Sibling inherits deceased parent\'s share together with other siblings.',
            throughRepresentation: true,
          });
        }
      } else {
        // No siblings - living parent gets everything
        shares.set(livingParent.person.id, {
          amount: netEstate,
          percentage: 100,
          relationshipType: RelationshipType.PARENT,
          explanation: 'Ainoa elossa oleva vanhempi perii kaiken (ei sisaruksia). / Only living parent inherits everything (no siblings).',
          throughRepresentation: false,
        });
      }
      return shares;
    }

    // Both parents deceased - siblings inherit
    const siblings = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.SIBLING
    );
    const livingSiblings = siblings.filter(r => !r.person.isDeceased);
    const deceasedSiblings = siblings.filter(r => r.person.isDeceased);

    // Get nieces/nephews for representation
    const niecesNephews = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.NIECE_NEPHEW &&
      !r.person.isDeceased
    );

    if (livingSiblings.length === 0 && niecesNephews.length === 0) {
      return shares; // No heirs in second parentela
    }

    const totalBranches = livingSiblings.length +
      (deceasedSiblings.length > 0 && niecesNephews.length > 0 ? Math.min(deceasedSiblings.length, niecesNephews.length) : 0);

    if (totalBranches === 0) {
      // Only nieces/nephews
      const sharePerHeir = netEstate / niecesNephews.length;
      const percentagePerHeir = 100 / niecesNephews.length;
      for (const nn of niecesNephews) {
        shares.set(nn.person.id, {
          amount: sharePerHeir,
          percentage: percentagePerHeir,
          relationshipType: RelationshipType.NIECE_NEPHEW,
          explanation: 'Sisarenlapsi/veljenlapsi perii sijaantulo-oikeudella. / Niece/nephew inherits by representation.',
          throughRepresentation: true,
        });
      }
      return shares;
    }

    const sharePerBranch = netEstate / totalBranches;
    const percentagePerBranch = 100 / totalBranches;

    for (const sibling of livingSiblings) {
      shares.set(sibling.person.id, {
        amount: sharePerBranch,
        percentage: percentagePerBranch,
        relationshipType: RelationshipType.SIBLING,
        explanation: 'Sisarus perii suoraan. / Sibling inherits directly.',
        throughRepresentation: false,
      });
    }

    // Nieces/nephews share deceased siblings' portions
    if (niecesNephews.length > 0 && deceasedSiblings.length > 0) {
      const deceasedBranches = Math.min(deceasedSiblings.length, niecesNephews.length);
      const totalForNiecesNephews = sharePerBranch * deceasedBranches;
      const sharePerNieceNephew = totalForNiecesNephews / niecesNephews.length;
      const percentagePerNieceNephew = (percentagePerBranch * deceasedBranches) / niecesNephews.length;

      for (const nn of niecesNephews) {
        shares.set(nn.person.id, {
          amount: sharePerNieceNephew,
          percentage: percentagePerNieceNephew,
          relationshipType: RelationshipType.NIECE_NEPHEW,
          explanation: 'Sisarenlapsi/veljenlapsi perii sijaantulo-oikeudella. / Niece/nephew inherits by representation.',
          throughRepresentation: true,
        });
      }
    }

    return shares;
  }

  /**
   * Calculate shares for third parentela
   */
  private calculateThirdParentelaShares(
    relatives: RelativeWithRelationship[],
    netEstate: number
  ): Map<PersonId, {
    amount: number;
    percentage: number;
    relationshipType: RelationshipType;
    explanation: string;
    throughRepresentation: boolean;
    representingDeceased?: PersonId;
  }> {
    const shares = new Map<PersonId, {
      amount: number;
      percentage: number;
      relationshipType: RelationshipType;
      explanation: string;
      throughRepresentation: boolean;
      representingDeceased?: PersonId;
    }>();

    // Grandparents first
    const grandparents = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.GRANDPARENT
    );
    const livingGrandparents = grandparents.filter(r => !r.person.isDeceased);

    if (livingGrandparents.length > 0) {
      const sharePerGp = netEstate / livingGrandparents.length;
      const percentagePerGp = 100 / livingGrandparents.length;

      for (const gp of livingGrandparents) {
        shares.set(gp.person.id, {
          amount: sharePerGp,
          percentage: percentagePerGp,
          relationshipType: RelationshipType.GRANDPARENT,
          explanation: 'Isovanhempi perii. / Grandparent inherits.',
          throughRepresentation: false,
        });
      }
      return shares;
    }

    // Grandparents deceased - aunts/uncles inherit
    const auntsUncles = relatives.filter(r =>
      r.relationship.relationshipType === RelationshipType.AUNT_UNCLE &&
      !r.person.isDeceased
    );

    if (auntsUncles.length > 0) {
      const sharePerAu = netEstate / auntsUncles.length;
      const percentagePerAu = 100 / auntsUncles.length;

      for (const au of auntsUncles) {
        shares.set(au.person.id, {
          amount: sharePerAu,
          percentage: percentagePerAu,
          relationshipType: RelationshipType.AUNT_UNCLE,
          explanation: 'Täti/setä/eno perii sijaantulo-oikeudella. HUOM: Serkut eivät peri! / Aunt/uncle inherits by representation. NOTE: Cousins do NOT inherit!',
          throughRepresentation: true,
        });
      }
    }

    return shares;
  }
}

/**
 * Factory function to create calculator
 */
export function createInheritanceCalculator(unitOfWork: IUnitOfWork): FinnishInheritanceCalculator {
  return new FinnishInheritanceCalculator(unitOfWork);
}
