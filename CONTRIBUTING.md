# Contributing to bit-a11y

Thank you for your interest in contributing to bit-a11y! This document provides guidelines for contributing to this project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

This project adheres to the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to a11y@bit.admin.ch.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Create a new branch for your changes
4. Make your changes
5. Run tests and linting
6. Submit a pull request

## Development Setup

### Prerequisites

- Node.js (version specified in `.nvmrc` or `package.json`)
- npm or pnpm
- Git

### Installation

```bash
# Clone your fork
git clone https://github.com/your-username/bit-a11y.git
cd bit-a11y

# Install dependencies
npm ci

# Run initial build to verify setup
npm run build
```

## Making Changes

### Branch Naming

Use descriptive branch names:

- `feature/description-of-feature`
- `fix/description-of-bug`
- `docs/description-of-doc-change`
- `refactor/description-of-refactor`
- `chore/description-of-chore`

### Code Style

- Follow the existing code style in the repository
- Run linting before committing: `npm run lint`
- Ensure TypeScript compiles without errors: `npm run typecheck`

### Accessibility Requirements

All contributions must meet accessibility standards:

- WCAG 2.1 AA compliance minimum
- Semantic HTML
- Proper ARIA attributes where needed
- Keyboard navigation support
- Sufficient color contrast
- Screen reader compatibility

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (white-space, formatting, etc.)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `chore`: Changes to the build process or auxiliary tools and libraries

### Examples

```
feat(button): add accessible focus indicator

fix(modal): prevent focus trap escape on tab

docs(readme): update installation instructions

chore(deps): update typescript to v5.3
```

## Pull Request Process

1. Ensure your branch is up to date with the target branch (usually `main`)
2. Run all tests and linting: `npm run check` (or equivalent)
3. Update documentation if needed
4. Fill out the pull request template completely
5. Request review from maintainers
6. Address review comments
7. Once approved, a maintainer will merge your PR

### Pull Request Requirements

- All CI checks must pass
- At least one maintainer approval required
- No merge conflicts with target branch
- Descriptive title and description
- Related issue referenced (if applicable)

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Writing Tests

- Write tests for all new functionality
- Maintain or improve code coverage
- Test accessibility features with appropriate tools
- Include both unit and integration tests where applicable

## Documentation

- Update README.md for user-facing changes
- Update API documentation for public API changes
- Add JSDoc comments for new public functions and classes
- Keep CHANGELOG.md updated (if applicable)

## Release Process

Releases are managed by maintainers. Version numbers follow [Semantic Versioning](https://semver.org/).

## Questions?

If you have questions about contributing, please open an issue or contact the maintainers at a11y@bit.admin.ch.