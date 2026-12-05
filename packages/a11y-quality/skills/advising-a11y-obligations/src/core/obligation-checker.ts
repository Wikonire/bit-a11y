/**
 * @bit-a11y/advising-a11y-obligations
 * Core logic for checking legal obligations
 */

import {
  FedlexClient,
  getDefaultClient,
  searchLaw,
  fetchATRelevantLaws,
  type FedlexArticle,
  type FedlexLawMetadata,
  type FedlexReference,
} from '@bit-a11y/fedlex-lookup';

import type {
  ObligationCheckInput,
  ObligationResult,
  ApplicableLaw,
  ApplicableArticle,
  Deadline,
  WCAGCriterionRef,
  Gap,
  Recommendation,
  OrganizationInfo,
  ProjectInfo,
  Language,
  DeadlinesInput,
  DeadlinesResult,
  GapAnalysisInput,
  GapAnalysisResult,
  LawDetailsInput,
  LawDetailsResult,
  ListLawsInput,
  ListLawsResult,
  DataQuality,
} from '../types.js';

import {
  getApplicableMappings,
  getDeadlinesForOrg,
  getCantonalLaws,
  getLawCategory,
  DEFAULT_ADVISING_CONFIG,
  type AdvisingConfig,
  type OrganizationType,
  type ProjectType,
  type ProjectScope,
} from '../config.js';
import { getCriterion } from '@bit-a11y/a11y-quality-shared';

import { format, parseISO, differenceInDays, isPast, isFuture } from 'date-fns';

// ============================================
// Obligation Checker Class
// ============================================

export class ObligationChecker {
  private client: FedlexClient;
  private config: AdvisingConfig;
  private lawCache: Map<string, FedlexLawMetadata> = new Map();
  private articleCache: Map<string, FedlexArticle> = new Map();

  constructor(config?: Partial<AdvisingConfig> & { fedlexClient?: FedlexClient }) {
    this.client = config?.fedlexClient || getDefaultClient();
    this.config = { ...DEFAULT_ADVISING_CONFIG, ...config };
  }

  // ============================================
  // Main Public Methods
  // ============================================

  async checkObligations(input: ObligationCheckInput): Promise<ObligationResult> {
    const { organization, project, language = this.config.defaultLanguage } = input;

    // Validate organization type
    const validOrgTypes: OrganizationType[] = ['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'];
    if (!validOrgTypes.includes(organization.type)) {
      throw new Error(`Invalid organization type: ${organization.type}. Valid types: ${validOrgTypes.join(', ')}`);
    }

    // 1. Get applicable federal laws
    const federalLaws = await this.getApplicableFederalLaws(organization, project, language);

    // 2. Get applicable cantonal laws (if applicable)
    const cantonalLaws = this.config.includeCantonalLaws
      ? await this.getApplicableCantonalLaws(organization, project, language)
      : [];

    // 3. Combine all applicable laws
    const allLaws = [...federalLaws, ...cantonalLaws];

    // 4. Extract deadlines
    const deadlines = this.extractDeadlines(organization.type, project);

    // 5. Determine required WCAG criteria
    const requiredCriteria = this.determineRequiredCriteria(allLaws, project);

    // 6. Generate recommendations
    const recommendations = this.generateRecommendations(allLaws, deadlines, requiredCriteria, organization, project);

    // Determine data quality
    let dataQuality: DataQuality = 'complete';

    // Input validation: kanton/gemeinde without canton specified
    if ((organization.type === 'kanton' || organization.type === 'gemeinde') && !organization.canton) {
      dataQuality = 'kanton-ohne-angabe';
    }
    // No laws found at all
    else if (allLaws.length === 0) {
      if (organization.type === 'bund') {
        // Bund must have federal laws (BehiG, DigiV, EMBAG, W013) - error if none found
        dataQuality = 'bund-ohne-treffer';
      } else if (organization.type === 'kanton' || organization.type === 'gemeinde') {
        // Check if canton explicitly has NO own law (EBGB source) vs not in DB
        const cantonLaws = getCantonalLaws(organization.canton || '');
        if (cantonLaws.length === 0) {
          // Distinguish: known canton with no law (ZH) vs unknown canton
          const KANTONE_OHNE_EIGENES_GESETZ = new Set(['ZH']); // Per EBGB April 2026
          if (organization.canton && KANTONE_OHNE_EIGENES_GESETZ.has(organization.canton)) {
            dataQuality = 'kein-kantonales-gesetz';
          } else {
            dataQuality = 'kanton-nicht-erfasst';
          }
        }
      } else if (organization.type === 'privat') {
        if (organization.canton) {
          // Private with canton - check cantonal law
          const cantonLaws = getCantonalLaws(organization.canton);
          if (cantonLaws.length === 0) {
            const KANTONE_OHNE_EIGENES_GESETZ = new Set(['ZH']);
            if (KANTONE_OHNE_EIGENES_GESETZ.has(organization.canton)) {
              dataQuality = 'kein-kantonales-gesetz';
            } else {
              dataQuality = 'kanton-nicht-erfasst';
            }
          }
        } else if (organization.mandate) {
          // Private with public mandate - BehiG Art. 6 applies (SR 151.3)
          dataQuality = 'privat-mit-oeffentlicher-aufgabe';
        } else {
          // Private without canton and no mandate - only eCH-0059 voluntary
          // But BehiG Art. 6 still applies if offering public services
          // We don't know if they offer public services, so partial
          dataQuality = 'partial';
        }
      } else if (organization.type === 'oeffentliches-unternehmen') {
        // Public enterprise - federal laws apply
        dataQuality = 'bund-ohne-treffer';
      } else {
        dataQuality = 'partial';
      }
    }
    // Laws found, but check for completeness
    else {
      // Federal laws found - check if all expected federal laws are present for this org type
      const expectedFederal = ['151.3', '172.019.1', '172.019', 'W013']; // BehiG, DigiV, EMBAG, W013
      const foundFederal = allLaws.filter(l => expectedFederal.includes(l.srNumber)).map(l => l.srNumber);
      const missingFederal = expectedFederal.filter(sr => !foundFederal.includes(sr));

      if (missingFederal.length > 0 && (organization.type === 'bund' || organization.type === 'oeffentliches-unternehmen')) {
        dataQuality = 'partial';
      }

      // Canton check for kanton/gemeinde
      if ((organization.type === 'kanton' || organization.type === 'gemeinde') && organization.canton) {
        const cantonLaws = getCantonalLaws(organization.canton);
        if (cantonLaws.length === 0) {
          const KANTONE_OHNE_EIGENES_GESETZ = new Set(['ZH']);
          if (KANTONE_OHNE_EIGENES_GESETZ.has(organization.canton)) {
            dataQuality = 'kein-kantonales-gesetz';
          } else {
            dataQuality = 'kanton-nicht-erfasst';
          }
        }
      }

      // Private with canton
      if (organization.type === 'privat' && organization.canton) {
        const cantonLaws = getCantonalLaws(organization.canton);
        if (cantonLaws.length === 0) {
          const KANTONE_OHNE_EIGENES_GESETZ = new Set(['ZH']);
          if (KANTONE_OHNE_EIGENES_GESETZ.has(organization.canton)) {
            dataQuality = 'kein-kantonales-gesetz';
          } else {
            dataQuality = 'kanton-nicht-erfasst';
          }
        }
      }
    }

    return {
      organization,
      project,
      applicableLaws: allLaws,
      deadlines,
      requiredCriteria,
      gaps: [], // Filled by gap_analysis
      recommendations,
      checkedAt: new Date().toISOString(),
      language,
      dataQuality,
    };
  }

  async getDeadlines(input: DeadlinesInput): Promise<DeadlinesResult> {
    const { laws, organization, language = this.config.defaultLanguage } = input;

    let orgType: ObligationCheckInput['organization']['type'] = 'bund';
    if (organization) {
      orgType = organization.type;
    }

    const deadlineMappings = laws
      ? DEADLINE_MAPPINGS.filter(m => laws.includes(m.srNumber))
      : getDeadlinesForOrg(orgType, this.config.includeUpcomingDeadlines);

    const deadlines: Deadline[] = [];
    const now = new Date();

    for (const mapping of deadlineMappings) {
      const lawMeta = await this.getLawMetadata(mapping.srNumber);
      const abbreviation = lawMeta?.abbreviation || { de: '', fr: '', it: '' };

      if (mapping.deadline === 'ongoing') {
        deadlines.push({
          law: mapping.srNumber,
          lawAbbreviation: abbreviation,
          article: mapping.articleNumber,
          requirement: mapping.requirement,
          deadline: 'ongoing',
          status: 'ongoing',
          source: `Fedlex: ${lawMeta?.title[language] || mapping.srNumber} Art. ${mapping.articleNumber}`,
        });
      } else {
        const deadlineDate = parseISO(mapping.deadline);
        const daysRemaining = differenceInDays(deadlineDate, now);
        const status = isPast(deadlineDate) ? 'passed' : 'upcoming';

        deadlines.push({
          law: mapping.srNumber,
          lawAbbreviation: abbreviation,
          article: mapping.articleNumber,
          requirement: mapping.requirement,
          deadline: mapping.deadline,
          status,
          daysRemaining: status === 'upcoming' ? daysRemaining : undefined,
          source: `Fedlex: ${lawMeta?.title[language] || mapping.srNumber} Art. ${mapping.articleNumber}`,
        });
      }
    }

    // Sort: upcoming first (soonest), then ongoing, then passed
    deadlines.sort((a, b) => {
      if (a.status === 'upcoming' && b.status !== 'upcoming') return -1;
      if (b.status === 'upcoming' && a.status !== 'upcoming') return 1;
      if (a.status === 'ongoing' && b.status === 'passed') return -1;
      if (b.status === 'ongoing' && a.status === 'passed') return 1;
      if (a.status === 'upcoming' && b.status === 'upcoming') {
        return (a.daysRemaining || 0) - (b.daysRemaining || 0);
      }
      return 0;
    });

    return {
      deadlines,
      summary: {
        total: deadlines.length,
        passed: deadlines.filter(d => d.status === 'passed').length,
        upcoming: deadlines.filter(d => d.status === 'upcoming').length,
        ongoing: deadlines.filter(d => d.status === 'ongoing').length,
      },
    };
  }

  async gapAnalysis(input: GapAnalysisInput): Promise<GapAnalysisResult> {
    const { earlReportPath, organization, project, language = this.config.defaultLanguage } = input;

    // Load EARL report
    const earlReport = await this.loadEARLReport(earlReportPath);

    // Get obligations
    const obligations = await this.checkObligations({ organization, project, language });

    // Map EARL assertions to WCAG criteria
    const testedCriteria = this.extractTestedCriteria(earlReport);

    // Find gaps
    const gaps: Gap[] = [];
    const passedCriteria: WCAGCriterionRef[] = [];
    const missingCriteria: WCAGCriterionRef[] = [];

    for (const required of obligations.requiredCriteria) {
      const tested = testedCriteria.get(required.criterion);

      if (!tested) {
        missingCriteria.push(required);
        gaps.push({
          criterion: required.criterion,
          title: required.title,
          description: `WCAG ${required.criterion} (${required.title}) is legally required but not tested`,
          severity: 'critical',
          legalBasis: required.legalBasis.join(', '),
          recommendation: `Implement automated and manual tests for WCAG ${required.criterion}`,
          effort: 'medium',
        });
      } else if (tested.status === 'failed') {
        gaps.push({
          criterion: required.criterion,
          title: required.title,
          description: `WCAG ${required.criterion} (${required.title}) failed testing`,
          severity: required.mandatory ? 'critical' : 'high',
          legalBasis: required.legalBasis.join(', '),
          recommendation: `Fix violations for WCAG ${required.criterion} and retest`,
          effort: 'high',
        });
      } else {
        passedCriteria.push(required);
      }
    }

    const criticalGaps = gaps.filter(g => g.severity === 'critical').length;
    const highGaps = gaps.filter(g => g.severity === 'high').length;

    const recommendations = this.generateRecommendationsFromGaps(gaps, obligations.applicableLaws);

    return {
      organization,
      project,
      earlReportPath,
      gaps,
      passedCriteria,
      missingCriteria,
      recommendations,
      summary: {
        totalRequired: obligations.requiredCriteria.length,
        passed: passedCriteria.length,
        failed: gaps.filter(g => g.severity === 'critical' || g.severity === 'high').length,
        notTested: missingCriteria.length,
        criticalGaps,
        highGaps,
      },
    };
  }

  async getLawDetails(input: LawDetailsInput): Promise<LawDetailsResult> {
    const { srNumber, article, language = this.config.defaultLanguage, date } = input;

    // Handle W013 (not in Fedlex - internal BIT directive)
    if (srNumber === 'W013') {
      return this.getW013Details(article, language);
    }

    const lawMeta = await this.getLawMetadata(srNumber);
    if (!lawMeta) {
      throw new Error(`Law ${srNumber} not found`);
    }

    let articleData: ApplicableArticle | undefined;
    let references: FedlexReference[] = [];

    if (article) {
      const fedlexArticle = await this.getArticleContent(srNumber, article, language, date);
      if (fedlexArticle) {
        articleData = {
          number: fedlexArticle.articleNumber || article,
          title: { de: fedlexArticle.title, fr: '', it: '' },
          text: { de: fedlexArticle.text, fr: '', it: '' },
          requirement: 'mandatory',
          eliId: fedlexArticle.id,
        };

        // Get reverse references
        try {
          references = await this.client.getReferencingProvisions(srNumber, article);
        } catch {
          // Ignore reference errors
        }
      }
    }

    const applicableLaw: ApplicableLaw = {
      srNumber: lawMeta.srNumber,
      eliId: lawMeta.eliId,
      title: lawMeta.title,
      abbreviation: lawMeta.abbreviation || { de: '', fr: '', it: '' },
      articles: lawMeta.articles.map(a => ({
        number: a.number,
        title: a.title,
        text: { de: '', fr: '', it: '' },
        requirement: 'mandatory',
        eliId: a.eliId,
      })),
      status: lawMeta.status === 'not_yet_in_force' ? 'upcoming' : lawMeta.status,
      category: getLawCategory(srNumber) as any,
    };

    return {
      law: applicableLaw,
      article: articleData,
      references,
    };
  }

  async listRegisteredLaws(input: ListLawsInput): Promise<ListLawsResult> {
    const { category, language = this.config.defaultLanguage } = input;

    // Use the FedlexClient to get registered laws
    const client = getDefaultClient();
    const srNumbers = client.getRegisteredLaws();
    const filtered = category && category !== 'all'
      ? srNumbers.filter(sr => getLawCategory(sr) === category)
      : srNumbers;

    return {
      laws: filtered.map(srNumber => ({
        srNumber,
        title: {
          de: client.getLawTitle(srNumber, 'de') || '',
          fr: client.getLawTitle(srNumber, 'fr') || '',
          it: client.getLawTitle(srNumber, 'it') || '',
        },
        abbreviation: {
          de: client.getLawAbbreviation(srNumber, 'de') || '',
          fr: client.getLawAbbreviation(srNumber, 'fr') || '',
          it: client.getLawAbbreviation(srNumber, 'it') || '',
        },
        category: getLawCategory(srNumber),
        status: 'in_force',
      })),
    };
  }

  /**
   * Get W013 details (internal BIT directive, not in Fedlex)
   */
  private getW013Details(article?: string, language: Language = 'de'): LawDetailsResult {
    const law: ApplicableLaw = {
      srNumber: 'W013',
      eliId: '',
      title: {
        de: 'Weisung nachhaltige digitale Transformation der Bundesverwaltung',
        fr: 'Instruction transformation numérique durable de l\'administration fédérale',
        it: 'Istruzione trasformazione digitale sostenibile dell\'amministrazione federale'
      },
      abbreviation: { de: 'W013', fr: 'W013', it: 'W013' },
      articles: [
        {
          number: '2.3.1.1',
          title: { de: 'Websites und mobile Anwendungen', fr: 'Sites web et applications mobiles', it: 'Siti web e applicazioni mobili' },
          text: { de: 'MÜSSEN die Kriterien auf Konformitätsstufe AA der WCAG 2.1 erfüllen', fr: '', it: '' },
          requirement: 'mandatory',
          wcagMapping: [
            '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
            '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5', '1.3.6',
            '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
            '2.1.1', '2.1.2', '2.1.4',
            '2.2.1', '2.2.2',
            '2.3.1', '2.3.2', '2.3.3',
            '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
            '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
            '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
            '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
            '4.1.1', '4.1.2', '4.1.3'
          ],
          eliId: '',
        },
        {
          number: '2.3.1.2',
          title: { de: 'Öffentlich zugängliche Dokumente', fr: 'Documents accessibles au public', it: 'Documenti accessibili al pubblico' },
          text: { de: 'MÜSSEN gemäss WCAG 2.1 barrierefrei sein. Für PDF-Dokumente SOLL die ISO Norm PDF/UA (ISO 14289-1) angewendet werden.', fr: '', it: '' },
          requirement: 'mandatory',
          wcagMapping: [
            '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
            '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5', '1.3.6',
            '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
            '2.1.1', '2.1.2', '2.1.4',
            '2.2.1', '2.2.2',
            '2.3.1', '2.3.2', '2.3.3',
            '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
            '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
            '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
            '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
            '4.1.1', '4.1.2', '4.1.3'
          ],
          eliId: '',
        },
        {
          number: '2.3.1.3',
          title: { de: 'Alternative Kommunikationsformen', fr: 'Formes de communication alternatives', it: 'Forme di comunicazione alternative' },
          text: { de: 'SOLLEN im Rahmen der Verhältnismässigkeit in Leichter Sprache und in Gebärdensprache zur Verfügung gestellt werden.', fr: '', it: '' },
          requirement: 'recommended',
          wcagMapping: ['3.1.5'],
          eliId: '',
        },
        {
          number: '2.3.1.4',
          title: { de: 'Native APPs', fr: 'Applications natives', it: 'App native' },
          text: { de: 'MÜSSEN die Kriterien auf Konformitätssstufe AA der WCAG 2.1 erfüllen.', fr: '', it: '' },
          requirement: 'mandatory',
          wcagMapping: [
            '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
            '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5', '1.3.6',
            '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
            '2.1.1', '2.1.2', '2.1.4',
            '2.2.1', '2.2.2',
            '2.3.1', '2.3.2', '2.3.3',
            '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
            '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
            '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
            '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
            '4.1.1', '4.1.2', '4.1.3'
          ],
          eliId: '',
        },
        {
          number: '2.3.1.5',
          title: { de: 'Erklärung zur Barrierefreiheit', fr: 'Déclaration d\'accessibilité', it: 'Dichiarazione di accessibilità' },
          text: { de: 'MÜSSEN eine regelmässig aktualisierte und leicht auffindbare Erklärung zur Barrierefreiheit aufweisen, in barrierefreiem und maschinenlesbarem Format.', fr: '', it: '' },
          requirement: 'mandatory',
          wcagMapping: ['2.4.1', '2.4.2', '2.4.4', '2.4.6', '3.1.1', '3.2.1', '3.2.2', '3.3.2'],
          eliId: '',
        },
        {
          number: '2.3.1.6',
          title: { de: 'Feedback-Mechanismus', fr: 'Mécanisme de retour', it: 'Meccanismo di feedback' },
          text: { de: 'MÜSSEN über einen Feedback-Mechanismus verfügen, der eine Melde-, eine Anfrage- und eine Antragsfunktion umfasst.', fr: '', it: '' },
          requirement: 'mandatory',
          wcagMapping: ['2.4.1', '2.4.4', '3.3.2'],
          eliId: '',
        },
      ],
      status: 'in_force',
      category: 'ict',
    };

    let articleData: ApplicableArticle | undefined;
    if (article) {
      const articleMeta = law.articles.find(a => a.number === article);
      if (articleMeta) {
        articleData = {
          number: articleMeta.number,
          title: articleMeta.title,
          text: articleMeta.text,
          requirement: articleMeta.requirement,
          wcagMapping: articleMeta.wcagMapping,
          eliId: articleMeta.eliId,
        };
      }
    }

    return {
      law,
      article: articleData,
      references: [],
    };
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  private async getApplicableFederalLaws(
    organization: OrganizationInfo,
    project: ProjectInfo | undefined,
    language: Language
  ): Promise<ApplicableLaw[]> {
    const mappings = getApplicableMappings(organization.type, project?.type, project?.scope);
    const uniqueSrNumbers = [...new Set(mappings.map(m => m.srNumber))];

    const laws: ApplicableLaw[] = [];

    for (const srNumber of uniqueSrNumbers) {
      const lawMeta = await this.getLawMetadata(srNumber);
      if (!lawMeta) continue;

      const lawMappings = mappings.filter(m => m.srNumber === srNumber);
      const articles: ApplicableArticle[] = [];

      for (const mapping of lawMappings) {
        const fedlexArticle = await this.getArticleContent(srNumber, mapping.articleNumber, language);
        if (fedlexArticle) {
          const titleObj = { de: '', fr: '', it: '' };
          const textObj = { de: '', fr: '', it: '' };
          titleObj[language] = fedlexArticle.title;
          textObj[language] = fedlexArticle.text;
          articles.push({
            number: fedlexArticle.articleNumber || mapping.articleNumber,
            title: titleObj,
            text: textObj,
            requirement: mapping.requirement,
            wcagMapping: mapping.wcagCriteria,
            eliId: fedlexArticle.id,
          });
        }
      }

      if (articles.length > 0) {
        laws.push({
          srNumber: lawMeta.srNumber,
          eliId: lawMeta.eliId,
          title: lawMeta.title,
          abbreviation: lawMeta.abbreviation || { de: '', fr: '', it: '' },
          articles,
          status: lawMeta.status === 'not_yet_in_force' ? 'upcoming' : lawMeta.status,
          category: getLawCategory(srNumber) as any,
        });
      }
    }

    return laws;
  }

  private async getApplicableCantonalLaws(
    organization: OrganizationInfo,
    project: ProjectInfo | undefined,
    language: Language
  ): Promise<ApplicableLaw[]> {
    if (!organization.canton || (organization.type !== 'kanton' && organization.type !== 'gemeinde')) {
      return [];
    }

    const cantonalLaws = getCantonalLaws(organization.canton);
    if (!cantonalLaws || cantonalLaws.length === 0) return [];

    // For cantonal laws, we can't fetch from Fedlex directly
    // Return basic info based on mapping with "ungeprüft" marker
    const laws: ApplicableLaw[] = [];

    for (const cantonalLaw of cantonalLaws) {
      const titleObj = { de: '', fr: '', it: '' };
      const textObj = { de: '', fr: '', it: '' };
      const noteDe = 'Kantonaler Gesetzestext nicht über Fedlex verfügbar. Verweis auf kantonale Gesetzessammlung (z. B. LexFind.ch)';
      const noteFr = 'Texte cantonal non disponible via Fedlex. Référence à la collection cantonale (ex. LexFind.ch)';
      const noteIt = 'Testo cantonale non disponibile tramite Fedlex. Riferimento alla raccolta cantonale (es. LexFind.ch)';
      titleObj[language] = `Art. ${cantonalLaw.keyArticles.join(', Art. ')}`;
      textObj[language] = language === 'fr' ? noteFr : language === 'it' ? noteIt : noteDe;

      const articles: ApplicableArticle[] = cantonalLaw.keyArticles.map((num: string) => ({
        number: num,
        title: { de: '', fr: '', it: '' },
        text: { ...textObj },
        requirement: 'mandatory' as const,
      }));
      // Set title in correct language
      articles.forEach((a, i) => { a.title[language] = `Art. ${cantonalLaw.keyArticles[i]}`; });

      laws.push({
        srNumber: cantonalLaw.srNumber,
        eliId: cantonalLaw.eliId || '',
        title: cantonalLaw.title,
        abbreviation: cantonalLaw.abbreviation,
        articles,
        status: 'in_force',
        category: 'at-crp',
      });
    }

    return laws;
  }

  private extractDeadlines(
    orgType: OrganizationType,
    project: ProjectInfo | undefined
  ): Deadline[] {
    const deadlineMappings = getDeadlinesForOrg(orgType, this.config.includeUpcomingDeadlines);
    const now = new Date();
    const deadlines: Deadline[] = [];

    for (const mapping of deadlineMappings) {
      if (mapping.deadline === 'ongoing') {
        deadlines.push({
          law: mapping.srNumber,
          lawAbbreviation: { de: '', fr: '', it: '' },
          article: mapping.articleNumber,
          requirement: mapping.requirement,
          deadline: 'ongoing',
          status: 'ongoing',
          source: `${mapping.srNumber} Art. ${mapping.articleNumber}`,
          unverified: mapping.unverified === true,
        });
      } else {
        const deadlineDate = parseISO(mapping.deadline);
        const daysRemaining = differenceInDays(deadlineDate, now);
        const status = isPast(deadlineDate) ? 'passed' : 'upcoming';

        deadlines.push({
          law: mapping.srNumber,
          lawAbbreviation: { de: '', fr: '', it: '' },
          article: mapping.articleNumber,
          requirement: mapping.requirement,
          deadline: mapping.deadline,
          status,
          daysRemaining: status === 'upcoming' ? daysRemaining : undefined,
          source: `${mapping.srNumber} Art. ${mapping.articleNumber}`,
          unverified: mapping.unverified === true,
        });
      }
    }

    // Fill in abbreviations
    for (const deadline of deadlines) {
      const mapping = LAW_ARTICLE_MAPPINGS.find(m => m.srNumber === deadline.law);
      if (mapping) {
        // We'll fill this properly when we have law metadata
      }
    }

    return deadlines;
  }

  private determineRequiredCriteria(
    laws: ApplicableLaw[],
    project: ProjectInfo | undefined
  ): WCAGCriterionRef[] {
    const criteriaMap = new Map<string, WCAGCriterionRef>();

    for (const law of laws) {
      for (const article of law.articles) {
        if (!article.wcagMapping) continue;

        for (const criterionId of article.wcagMapping) {
          const wcagCriterion = getCriterion(criterionId);
          if (!wcagCriterion) continue;

          const existing = criteriaMap.get(criterionId);
          const isMandatory = article.requirement === 'mandatory';

          if (!existing || (isMandatory && !existing.mandatory)) {
            criteriaMap.set(criterionId, {
              criterion: wcagCriterion.id,
              title: wcagCriterion.title,
              level: wcagCriterion.level,
              legalBasis: [`${law.srNumber} Art. ${article.number}`],
              mandatory: isMandatory,
              sourceArticles: [`${law.srNumber} Art. ${article.number}`],
            });
          } else if (isMandatory) {
            existing.legalBasis.push(`${law.srNumber} Art. ${article.number}`);
            existing.sourceArticles.push(`${law.srNumber} Art. ${article.number}`);
          }
        }
      }
    }

    return Array.from(criteriaMap.values()).sort((a, b) => {
      // Sort by level (A first), then by criterion number
      if (a.level !== b.level) return a.level === 'A' ? -1 : 1;
      return a.criterion.localeCompare(b.criterion, undefined, { numeric: true });
    });
  }

  private generateRecommendations(
    laws: ApplicableLaw[],
    deadlines: Deadline[],
    criteria: WCAGCriterionRef[],
    organization: OrganizationInfo,
    project: ProjectInfo | undefined
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // Immediate: Upcoming deadlines
    const upcomingDeadlines = deadlines.filter(d => d.status === 'upcoming');
    for (const deadline of upcomingDeadlines) {
      const days = deadline.daysRemaining || 0;
      recommendations.push({
        priority: days <= 30 ? 'immediate' : 'short-term',
        action: `Meet deadline for ${deadline.requirement} by ${deadline.deadline}`,
        legalBasis: deadline.law,
        effort: 'high',
        wcagCriteria: this.getWCAGForLawArticle(deadline.law, deadline.article),
      });
    }

    // Short-term: Mandatory criteria not yet implemented
    const mandatoryCriteria = criteria.filter(c => c.mandatory);
    if (mandatoryCriteria.length > 0) {
      recommendations.push({
        priority: 'short-term',
        action: `Implement ${mandatoryCriteria.length} mandatory WCAG criteria`,
        legalBasis: mandatoryCriteria.flatMap(c => c.legalBasis).join(', '),
        effort: 'high',
        wcagCriteria: mandatoryCriteria.map(c => c.criterion),
      });
    }

    // Medium-term: Testing setup
    recommendations.push({
      priority: 'medium-term',
      action: 'Set up three-tier testing (VSR, real SR, manual with experts)',
      legalBasis: 'W013 Kap. 3, eCH-0059 V3',
      effort: 'medium',
    });

    // Long-term: Cantonal compliance (if applicable)
    if (organization.type === 'kanton' || organization.type === 'gemeinde') {
      recommendations.push({
        priority: 'long-term',
        action: `Verify compliance with ${organization.canton} cantonal accessibility law`,
        legalBasis: `Kantonal law for ${organization.canton}`,
        effort: 'medium',
      });
    }

    return recommendations;
  }

  private generateRecommendationsFromGaps(
    gaps: Gap[],
    laws: ApplicableLaw[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const criticalGaps = gaps.filter(g => g.severity === 'critical');
    const highGaps = gaps.filter(g => g.severity === 'high');

    if (criticalGaps.length > 0) {
      recommendations.push({
        priority: 'immediate',
        action: `Fix ${criticalGaps.length} critical accessibility gaps`,
        legalBasis: criticalGaps.map(g => g.legalBasis).join(', '),
        effort: 'high',
        wcagCriteria: criticalGaps.map(g => g.criterion),
      });
    }

    if (highGaps.length > 0) {
      recommendations.push({
        priority: 'short-term',
        action: `Fix ${highGaps.length} high-severity accessibility gaps`,
        legalBasis: highGaps.map(g => g.legalBasis).join(', '),
        effort: 'high',
        wcagCriteria: highGaps.map(g => g.criterion),
      });
    }

    return recommendations;
  }

  private async loadEARLReport(path: string): Promise<any> {
    const { readFile } = await import('fs/promises');
    const content = await readFile(path, 'utf-8');
    return JSON.parse(content);
  }

  private extractTestedCriteria(earlReport: any): Map<string, { status: string; assertions: any[] }> {
    const criteriaMap = new Map<string, { status: string; assertions: any[] }>();

    if (!earlReport['@graph']) return criteriaMap;

    for (const item of earlReport['@graph']) {
      if (item['@type'] === 'earl:Assertion') {
        const test = item['earl:test'];
        const outcome = item['earl:outcome'];
        const criterion = this.extractWCAGCriterion(test);

        if (criterion) {
          const status = outcome?.['earl:outcome'] || 'unknown';
          const existing = criteriaMap.get(criterion) || { status: 'passed', assertions: [] };
          existing.assertions.push(item);
          if (status === 'failed') existing.status = 'failed';
          criteriaMap.set(criterion, existing);
        }
      }
    }

    return criteriaMap;
  }

  private extractWCAGCriterion(test: any): string | null {
    if (!test) return null;

    // Check for WCAG criterion in test description or ID
    const testId = test['@id'] || '';
    const description = test['dct:description'] || '';

    // Pattern: wcag143, wcag_1_4_3, 1.4.3, etc.
    const patterns = [
      /wcag[_\-]?(\d+)[_\-]?(\d+)[_\-]?(\d+)/i,
      /(\d+)\.(\d+)\.(\d+)/,
    ];

    for (const pattern of patterns) {
      const match = testId.match(pattern) || description.match(pattern);
      if (match) {
        return `${match[1]}.${match[2]}.${match[3]}`;
      }
    }

    return null;
  }

  private getWCAGForLawArticle(srNumber: string, articleNumber: string): string[] {
    const mapping = LAW_ARTICLE_MAPPINGS.find(
      m => m.srNumber === srNumber && m.articleNumber === articleNumber
    );
    return mapping?.wcagCriteria || [];
  }

  // ============================================
  // Fedlex Client Helpers with Caching
  // ============================================

  private async getLawMetadata(srNumber: string): Promise<FedlexLawMetadata> {
    if (this.lawCache.has(srNumber)) {
      return this.lawCache.get(srNumber)!;
    }

    const metadata = await this.client.getLawMetadata(srNumber);
    this.lawCache.set(srNumber, metadata);
    return metadata;
  }

  private async getArticleContent(
    srNumber: string,
    article: string,
    language: Language = 'de',
    date?: string
  ): Promise<FedlexArticle | null> {
    const cacheKey = `${srNumber}:${article}:${language}:${date || 'current'}`;

    if (this.articleCache.has(cacheKey)) {
      return this.articleCache.get(cacheKey)!;
    }

    try {
      const articleData = await this.client.getArticle(srNumber, article, { language, date });
      this.articleCache.set(cacheKey, articleData);
      return articleData;
    } catch {
      return null;
    }
  }
}

// Import DEADLINE_MAPPINGS and LAW_ARTICLE_MAPPINGS from config
import { DEADLINE_MAPPINGS, LAW_ARTICLE_MAPPINGS } from '../config.js';