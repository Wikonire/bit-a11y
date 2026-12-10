import {
  Rule,
  SchematicContext,
  Tree,
  apply,
  url,
  template,
  move,
  chain,
  mergeWith,
  strings,
  noop,
  filter
} from '@angular-devkit/schematics';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';

export interface CiCdOptions {
  ciSystem: 'github-actions' | 'gitlab-ci' | 'jenkins' | 'all';
  projectName: string;
  repositoryUrl: string;
  branchStrategy?: 'main-only' | 'main-pr' | 'gitflow' | 'trunk';
  nodeVersion?: string;
  testUrl?: string;
  a11yConfigPath?: string;
  testUrls?: string[];
  authType?: 'none' | 'cookie' | 'oidc' | 'basic';
  authLoginUrl?: string;
  authTestUserEnv?: string;
  playwrightBrowsers?: Array<'chromium' | 'firefox' | 'webkit'>;
  automatedTestGenerationFailOn?: Array<'critical' | 'high' | 'medium' | 'low'>;
  regressionATTestsSchedule?: string;
  regressionATTestsMatrix?: Array<{ runner: string; sr: 'nvda' | 'voiceover' | 'orca'; browser: string }>;
  manualDevTestsJourneys?: Array<'keyboard' | 'zoom200' | 'forms' | 'headings' | 'links' | 'reduce-motion' | 'full-flow'>;
  expertPool?: 'internal' | 'external-agency' | 'mixed';
  minExperts?: number;
  compensationModel?: 'hourly' | 'per-session' | 'per-feature';
  generateContracts?: boolean;
  notifications?: Array<'slack' | 'teams' | 'email' | 'none'>;
  artifactRetentionDays?: number;
  skipInstall?: boolean;
  manualATTestsMandatory?: boolean;
  manualATTestsTrigger?: string;
}

export interface A11yConfig {
  projectName: string;
  baseUrl: string;
  testTargets: {
    automatedTestGeneration: {
      urls: string[];
      waitFor?: string;
      auth?: {
        type: 'none' | 'cookie' | 'oidc' | 'basic';
        loginUrl?: string;
        testUserEnv?: string;
      };
    };
    regressionATTests: {
      journeys: Array<{ name: string; url: string; steps: string[] }>;
    };
    manualDevTests: {
      journeys: string[];
      pages: string[];
    };
    manualATTests: {
      criticalFlows: string[];
    };
  };
}

// REMINDER: No emoji/Unicode in generated output. Use Title Case labels.
// Exception: --icon-friendly opt-in only at runtime in accessible-cli-output.

export function ciCdSchematic(options: CiCdOptions): Rule {
  return async (host: Tree, context: SchematicContext) => {
    const normalizedOptions = normalizeOptions(options, host);

    context.logger.info(`Generating Four-Test-Type A11y CI/CD for: ${normalizedOptions.projectName}`);
    context.logger.info(`   CI System: ${normalizedOptions.ciSystem}`);
    context.logger.info(`   Repository: ${normalizedOptions.repositoryUrl}`);
    context.logger.warn(`   Warning: Manual AT Tests (Paid Disabled Experts) is MANDATORY - cannot be disabled`);

    // Build template rules based on CI system
    const rules: Rule[] = [];

    // Always generate scripts and docs
    rules.push(generateScriptsAndDocs(normalizedOptions));

    // Generate CI system specific configs
    switch (normalizedOptions.ciSystem) {
      case 'github-actions':
      case 'all':
        rules.push(generateGitHubActions(normalizedOptions));
        break;
      case 'gitlab-ci':
        rules.push(generateGitLabCI(normalizedOptions));
        break;
      case 'jenkins':
        rules.push(generateJenkins(normalizedOptions));
        break;
    }

    return chain([
      ...rules,
      // Add npm install task if not skipped
      !normalizedOptions.skipInstall ? (host: Tree, context: SchematicContext) => {
        context.addTask(new NodePackageInstallTask());
        return host;
      } : noop(),
      // Show post-generation instructions
      (host: Tree, context: SchematicContext) => {
        context.logger.info('');
        context.logger.info('Ok: A11y CI/CD generated successfully!');
        context.logger.info('');
        context.logger.info('Generated:');
        context.logger.info('   Scripts: scripts/ci/manual-dev-tests-checklist.sh, scripts/ci/manual-at-tests-contract.sh, scripts/a11y-triage.ts');
        context.logger.info('   Docs: docs/a11y-ci-cd/ (DoD, expert onboarding, transparency register, barrier template)');
        context.logger.info('   Package.json scripts: (see scripts/package-json-scripts.json)');
        if (normalizedOptions.ciSystem === 'github-actions' || normalizedOptions.ciSystem === 'all') {
          context.logger.info('   GitHub Actions: .github/workflows/a11y-{automated-test-generation,regression-at-tests,manual-dev-tests,manual-at-tests}.yml');
        }
        if (normalizedOptions.ciSystem === 'gitlab-ci' || normalizedOptions.ciSystem === 'all') {
          context.logger.info('   GitLab CI: .gitlab-ci.yml');
        }
        if (normalizedOptions.ciSystem === 'jenkins' || normalizedOptions.ciSystem === 'all') {
          context.logger.info('   Jenkins: Jenkinsfile');
        }
        context.logger.info('');
        context.logger.info('Next steps:');
        context.logger.info('   1. Review generated workflows');
        context.logger.info('   2. Add npm scripts from scripts/package-json-scripts.json to your package.json');
        context.logger.info('   3. Configure secrets: EXPERT_POOL_API, NOTIFICATION_WEBHOOK, SLACK_WEBHOOK_URL, EMAIL_RECIPIENTS');
        context.logger.info('   4. Add expert pool contacts to contracts/expert-contacts.json');
        context.logger.info('   5. Run Automated Test Generation locally: npm run a11y:automated-test-generation');
        context.logger.info('   6. Test Regression AT Tests locally: npm run a11y:regression-at-tests:nvda (etc.)');
        context.logger.info('   7. Use Manual Dev Tests checklist: ./scripts/ci/manual-dev-tests-checklist.sh');
        context.logger.info('   8. Schedule Manual AT Tests experts: ./scripts/ci/manual-at-tests-contract.sh');
        context.logger.info('   9. Run requirement gate: npx tsx scripts/a11y-triage.ts <story.md>');
        context.logger.info('');
        context.logger.info('Documentation in docs/a11y-ci-cd/');
        return host;
      }
    ]);
  };
}

function generateScriptsAndDocs(options: CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig }): Rule {
  const templateSource = apply(url('./templates'), [
    filter(path => {
      // Scripts, docs, and a11yrc config
      return path.startsWith('scripts/') || path.startsWith('docs/') || path === 'a11yrc.json.template';
    }),
    template({
      ...options,
      ...strings,
      now: new Date().toISOString(),
      year: new Date().getFullYear(),
      manualATTestsNotice: 'Warning: MANDATORY: Manual AT Tests (Paid Disabled Experts) per Feature & Release per DoD',
      a11yConfig: options.a11yConfig
    }),
    move(options.projectRoot || '.')
  ]);

  return mergeWith(templateSource);
}

function generateGitHubActions(options: CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig }): Rule {
  const templateSource = apply(url('./templates'), [
    filter(path => path.startsWith('.github/workflows/')),
    template({
      ...options,
      ...strings,
      now: new Date().toISOString(),
      year: new Date().getFullYear(),
      manualATTestsNotice: 'Warning: MANDATORY: Manual AT Tests (Paid Disabled Experts) per Feature & Release per DoD',
      a11yConfig: options.a11yConfig
    }),
    move(options.projectRoot || '.')
  ]);

  return mergeWith(templateSource);
}

function generateGitLabCI(options: CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig }): Rule {
  const templateSource = apply(url('./templates'), [
    filter(path => path === '.gitlab-ci.yml.template'),
    template({
      ...options,
      ...strings,
      now: new Date().toISOString(),
      year: new Date().getFullYear(),
      manualATTestsNotice: 'Warning: MANDATORY: Manual AT Tests (Paid Disabled Experts) per Feature & Release per DoD',
      a11yConfig: options.a11yConfig
    }),
    move(options.projectRoot || '.')
  ]);

  return mergeWith(templateSource);
}

function generateJenkins(options: CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig }): Rule {
  const templateSource = apply(url('./templates'), [
    filter(path => path === 'Jenkinsfile.template'),
    template({
      ...options,
      ...strings,
      now: new Date().toISOString(),
      year: new Date().getFullYear(),
      manualATTestsNotice: 'Warning: MANDATORY: Manual AT Tests (Paid Disabled Experts) per Feature & Release per DoD',
      a11yConfig: options.a11yConfig
    }),
    move(options.projectRoot || '.')
  ]);

  return mergeWith(templateSource);
}

function normalizeOptions(options: CiCdOptions, host: Tree): (CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig }) {
  let projectRoot = '';
  if (host.exists('package.json')) {
    projectRoot = '.';
  } else if (host.exists('angular.json')) {
    projectRoot = '.';
  }

  let repositoryUrl = options.repositoryUrl;
  if (!repositoryUrl) {
    repositoryUrl = 'https://github.com/ORG/REPO';
  }

  let projectName = options.projectName;
  if (!projectName && host.exists('package.json')) {
    try {
      const pkg = JSON.parse(host.read('package.json')!.toString());
      projectName = pkg.name?.replace(/^@.*\//, '') || 'a11y-project';
    } catch {
      projectName = 'a11y-project';
    }
  }

  // Read existing .a11yrc.json or create default config
  const configPath = options.a11yConfigPath || '.a11yrc.json';
  let a11yConfig: A11yConfig;

  if (host.exists(configPath)) {
    try {
      const existingConfig = JSON.parse(host.read(configPath)!.toString());
      a11yConfig = existingConfig as A11yConfig;
    } catch {
      a11yConfig = createDefaultA11yConfig(projectName, options);
    }
  } else {
    a11yConfig = createDefaultA11yConfig(projectName, options);
  }

  return {
    ...options,
    projectName: projectName || 'a11y-project',
    repositoryUrl,
    projectRoot,
    a11yConfig,
    manualATTestsMandatory: true,
    manualATTestsTrigger: 'per-feature,per-release',
    minExperts: Math.max(options.minExperts || 2, 2)
  } as CiCdOptions & { projectRoot: string; a11yConfig: A11yConfig };
}

function createDefaultA11yConfig(projectName: string, options: CiCdOptions): A11yConfig {
  const baseUrl = options.testUrl || 'http://localhost:4200';
  const testUrls = options.testUrls && options.testUrls.length > 0
    ? options.testUrls
    : ['/', '/kontakt', '/login'];
  const authType = options.authType || 'none';
  const authLoginUrl = options.authLoginUrl || '/login';
  const authTestUserEnv = options.authTestUserEnv || 'E2E_TEST_USER';

  return {
    projectName,
    baseUrl,
    testTargets: {
      automatedTestGeneration: {
        urls: testUrls,
        waitFor: 'networkidle',
        auth: authType !== 'none' ? {
          type: authType,
          loginUrl: authLoginUrl,
          testUserEnv: authTestUserEnv
        } : { type: 'none' }
      },
      regressionATTests: {
        journeys: testUrls.map(url => ({
          name: `Journey: ${url}`,
          url,
          steps: ['navigate', 'verify-loaded']
        }))
      },
      manualDevTests: {
        journeys: options.manualDevTestsJourneys || ['keyboard', 'zoom200', 'forms', 'headings', 'links', 'reduce-motion', 'full-flow'],
        pages: testUrls
      },
      manualATTests: {
        criticalFlows: testUrls.slice(0, 3).map(url => `Critical flow: ${url}`)
      }
    }
  };
}

export default ciCdSchematic;