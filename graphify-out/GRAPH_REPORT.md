# Graph Report - .  (2026-12-09)

## Corpus Check
- Corpus is ~15,859 words - fits in a single context window. You may not need a graph.

## Summary
- 190 nodes · 251 edges · 13 communities (12 shown, 1 thin omitted)
- Extraction: 86% EXTRACTED · 14% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Handbook, Holidays & Salary
- NPM Dependencies
- Server, Config & Providers
- Finance Policies
- Ingest Pipeline
- Leave Policies
- Package Manifest
- Incident Response
- IT Security
- Code of Conduct
- Disciplinary Process
- Input Sanitization

## God Nodes (most connected - your core abstractions)
1. `Employee Handbook 2026 (employee_handbook.md)` - 42 edges
2. `Incident Response Runbook (all_incident_runbook.md)` - 6 edges
3. `IT Security Handbook (all_it_security_handbook.md)` - 6 edges
4. `Travel and Expense Policy (finance_expense_policy.md)` - 6 edges
5. `Disciplinary Process (hr_disciplinary_process.md)` - 6 edges
6. `Leave Policy v2.0 - current (hr_leave_policy_v2.md)` - 6 edges
7. `Code of Conduct (all_code_of_conduct.md)` - 5 edges
8. `Incident Response Times (Sev1 5 min / Sev2 15 min)` - 5 edges
9. `Office Hours and Holiday List 2026 (all_office_holiday_list.md)` - 5 edges
10. `Leave Policy v1.0 - superseded (hr_leave_policy_v1.md)` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Handbook Speak Up, Ethics Line and No Retaliation` --semantically_similar_to--> `Raising Concerns and Anonymous Ethics Line`  [INFERRED] [semantically similar]
  docs/employee_handbook.md → docs/all_code_of_conduct.md
- `Handbook Incident Commander Duties` --semantically_similar_to--> `Incident Commander Role`  [INFERRED] [semantically similar]
  docs/employee_handbook.md → docs/all_incident_runbook.md
- `Handbook Post-Incident Review (blameless)` --semantically_similar_to--> `Post-Incident Review (5 working days)`  [INFERRED] [semantically similar]
  docs/employee_handbook.md → docs/all_incident_runbook.md
- `Handbook Password and MFA Rule` --semantically_similar_to--> `Password Length (14 chars) and Mandatory MFA`  [INFERRED] [semantically similar]
  docs/employee_handbook.md → docs/all_it_security_handbook.md
- `Handbook Lost Device Reporting (1 hour)` --semantically_similar_to--> `Lost or Stolen Device Reporting (1 hour, ext 5000)`  [INFERRED] [semantically similar]
  docs/employee_handbook.md → docs/all_it_security_handbook.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Incident Response Flow (severity, response times, escalation, commander, review)** — docs_all_incident_runbook_severity_levels, docs_all_incident_runbook_response_times, docs_all_incident_runbook_escalation, docs_all_incident_runbook_incident_commander, docs_all_incident_runbook_post_incident_review [EXTRACTED 1.00]
- **Information Security Baseline Controls** — docs_all_it_security_handbook_password_and_mfa, docs_all_it_security_handbook_lost_device_reporting, docs_all_it_security_handbook_vpn_on_public_wifi, docs_all_it_security_handbook_approved_software_catalogue, docs_all_it_security_handbook_phishing_reporting [EXTRACTED 1.00]
- **Finance Approval and Internal Control Mechanisms** — docs_finance_budget_approval_approval_limits, docs_finance_budget_approval_vendor_quotes, docs_finance_budget_approval_overspend_reapproval, docs_finance_audit_checklist_segregation_of_duties, docs_finance_audit_checklist_audit_schedule [INFERRED 0.75]

## Communities (13 total, 1 thin omitted)

### Community 0 - "Handbook, Holidays & Salary"
Cohesion: 0.08
Nodes (34): Office Hours and Holiday List 2026 (all_office_holiday_list.md), Badge Reader Servicing (first Monday monthly), 12 Paid Company Holidays 2026, Office Hours (9:30-18:00) and Core Hours (11:00-16:00), Employee Handbook 2026 (employee_handbook.md), Five Company Values, Compensation and Pay Confidentiality, Compensatory Time Off (1 day per day, within 60 days) (+26 more)

### Community 1 - "NPM Dependencies"
Cohesion: 0.06
Nodes (33): cors, dotenv, express, gray-matter, grey-matter, langchain, @langchain/classic, @langchain/cohere (+25 more)

### Community 2 - "Server, Config & Providers"
Cohesion: 0.10
Nodes (25): app, COLLECTION, DB_NAME, DIMS, EMBEDDING_KEY, NOT_FOUND, TEAMS, TEXT_INDEX_NAME (+17 more)

### Community 3 - "Finance Policies"
Cohesion: 0.21
Nodes (13): Internal Audit Checklist (finance_audit_checklist.md), Quarterly Internal Audit (25 sampled transactions), Finance Director (exception approver), Month-End Close (5 working days), Financial Record Retention (7 years), Segregation of Duties (approver is not releaser), Budget and Purchase Approval Guideline (finance_budget_approval.md), Annual Budget Cycle (Sep start, 31 Oct submit, 30 Nov approve) (+5 more)

### Community 4 - "Ingest Pipeline"
Cohesion: 0.19
Nodes (9): KEYS, parseDoc(), REQUIRED, TEAMS, loader, seenSources, sizeSplitter, splitBySection() (+1 more)

### Community 5 - "Leave Policies"
Cohesion: 0.23
Nodes (12): Year-End Shutdown (28-31 December, no leave charged), Handbook Leave Requests and Manager Response (3 days), Leave Policy v1.0 - superseded (hr_leave_policy_v1.md), v1 Annual Leave (20 days, carry over 3), v1 Parental Leave (16 / 2 weeks), v1 Requesting Leave (email, 7 working days notice), v1 Sick Leave (10 days, certificate after 3 days), Leave Policy v2.0 - current (hr_leave_policy_v2.md) (+4 more)

### Community 6 - "Package Manifest"
Cohesion: 0.18
Nodes (10): author, description, keywords, license, main, name, scripts, start (+2 more)

### Community 7 - "Incident Response"
Cohesion: 0.27
Nodes (10): Incident Response Runbook (all_incident_runbook.md), Automatic Escalation to Engineering Manager (10 min), Incident Commander Role, On-Call Engineer Role, Post-Incident Review (5 working days), Incident Response Times (Sev1 5 min / Sev2 15 min), Severity Levels 1-3, Handbook Incident Commander Duties (+2 more)

### Community 8 - "IT Security"
Cohesion: 0.20
Nodes (10): IT Security Handbook (all_it_security_handbook.md), Approved Software Catalogue and IT Ticket (5 working days), Lost or Stolen Device Reporting (1 hour, ext 5000), Password Length (14 chars) and Mandatory MFA, Phishing Reporting (Report Phish button), VPN on Public Wi-Fi, Handbook Lost Device Reporting (1 hour), Handbook Password and MFA Rule (+2 more)

### Community 9 - "Code of Conduct"
Cohesion: 0.22
Nodes (9): Code of Conduct (all_code_of_conduct.md), Conflict of Interest Declaration (7 days, written), Gifts and Hospitality Rule (declare over 50 USD, refuse cash), No Retaliation Principle, Raising Concerns and Anonymous Ethics Line, Respectful Workplace Standard, Handbook Conflicts of Interest Declaration, Handbook Speak Up, Ethics Line and No Retaliation (+1 more)

### Community 10 - "Disciplinary Process"
Cohesion: 0.28
Nodes (9): Handbook Disciplinary Matters Pointer, Formal Grievance Process (ack 2 days, outcome 20 days, appeal 5 days to CPO), Performance Improvement Plan (60 days), Disciplinary Process (hr_disciplinary_process.md), Appeals (5 working days, HR Director final), Disciplinary Hearings (one companion, outcome in 5 days), HR Director (appeals decision maker), Investigation (start 3 days, finish 10 working days) (+1 more)

## Knowledge Gaps
- **54 isolated node(s):** `name`, `version`, `main`, `type`, `start` (+49 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Employee Handbook 2026 (employee_handbook.md)` connect `Handbook, Holidays & Salary` to `Leave Policies`, `Incident Response`, `IT Security`, `Code of Conduct`, `Disciplinary Process`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **Why does `dependencies` connect `NPM Dependencies` to `Package Manifest`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Why does `Travel and Expense Policy (finance_expense_policy.md)` connect `Handbook, Holidays & Salary` to `Finance Policies`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **What connects `name`, `version`, `main` to the rest of the system?**
  _54 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Handbook, Holidays & Salary` be split into smaller, more focused modules?**
  _Cohesion score 0.08021390374331551 - nodes in this community are weakly interconnected._
- **Should `NPM Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._
- **Should `Server, Config & Providers` be split into smaller, more focused modules?**
  _Cohesion score 0.10483870967741936 - nodes in this community are weakly interconnected._