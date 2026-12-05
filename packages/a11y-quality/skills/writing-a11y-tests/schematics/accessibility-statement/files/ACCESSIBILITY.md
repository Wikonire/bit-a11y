# Accessibility Statement for <%= projectName %>

This accessibility statement applies to **<%= projectName %>**, provided by **<%= organizationName %>**.

## Status

**Conformance:** <%= status === 'full' ? 'Fully conformant' : status === 'partial' ? 'Partially conformant' : 'Non-conformant' %> with [WCAG <%= wcagVersion %> Level <%= wcagLevel %>](https://www.w3.org/WAI/standards-guidelines/wcag/).

**Last updated:** <%= new Date().toISOString().split('T')[0] %>
**Last audit:** <%= lastAuditDate %>
**Audit performed by:** <%= auditor %>

## Feedback

We welcome your feedback on the accessibility of <%= projectName %>. Please let us know if you encounter accessibility barriers:

- **Email:** <%= contactEmail %>
- **Feedback form:** <%= contactUrl %>

We aim to respond to accessibility feedback within 5 business days.

## Known Limitations

Despite our best efforts to ensure accessibility of <%= projectName %>, there may be some limitations. Below is a description of known limitations and potential solutions.

<% knownIssues.forEach((issue, index) => { %>
<%= index + 1 %>. **<%= issue %>**
   - *Remediation timeline:* <%= remediationTimeline %>
<% }); %>

## Assessment Approach

Accessibility of <%= projectName %> was assessed using the following approaches:

- **Testing methodology:** <%= testingMethodology %>
- **Automated testing:** axe-core, Virtual Screen Reader (VSR) on every commit
- **Screen reader testing:** NVDA, VoiceOver, Orca (nightly via Guidepup)
- **Manual testing:** Paid disabled experts (pre-release audits)

## Technical Specifications

Accessibility of <%= projectName %> relies on the following technologies to work with the particular combination of web browser and assistive technologies or plugins installed on your computer:

<% technologies.forEach(tech => { %>
- <%= tech %>
<% }); %>

These technologies are relied upon for conformance with the accessibility standards used.

## Supported Environments

<%= projectName %> has been tested with the following browser and assistive technology combinations:

<% supportedEnvironments.forEach(env => { %>
- <%= env %>
<% }); %>

## Legal Obligations (Switzerland)

This statement addresses requirements under:

- **BehiG** (Disability Equality Act, SR 151.3) – Art. 8: Reasonable accommodations
- **DigiV** (Ordinance on Digital Accessibility, SR 172.019.1) – Art. 40: Accessibility of digital services
- **W013 v1.0** (2026-01-01) – WCAG 2.1 AA for websites (federal)
- **eCH-0059 V3** – WCAG 2.1 AA (federal standard)
- **UN CRPD** – Convention on Rights of Persons with Disabilities
- **GA Resolution A/RES/80/305** – Accessibility of UN digital content

Canton-specific laws may apply additionally (e.g., Kantonale Behindertengleichstellungsgesetze).

## Continuous Improvement

Accessibility is an ongoing process. We:

- Test every commit with automated tools (axe-core, VSR)
- Run screen reader regression tests nightly (NVDA, VoiceOver, Orca)
- Conduct manual audits with paid disabled experts before releases
- Track and prioritize remediation based on user impact
- Publish EARL 1.0 JSON-LD reports for transparency

## Formal Complaints

If you are not satisfied with our response to your accessibility feedback, you may contact:

- **Swiss Federal Bureau for Equality of People with Disabilities (EBGB)**
- **Canton-specific disability equality offices**

## References

- [WCAG <%= wcagVersion %>](https://www.w3.org/WAI/standards-guidelines/wcag/)
- [EARL 1.0 Schema](https://www.w3.org/ns/earl/)
- [GitHub Accessibility Statements](https://github.com/orgs/community/discussions/45554)
- [BIT/FOITT Accessibility Policy](https://www.bit.admin.ch/accessibility)

---

*This statement was generated using the a11y-quality accessibility toolkit.*
*Template version: 1.0 | Generated: <%= new Date().toISOString().split('T')[0] %>*