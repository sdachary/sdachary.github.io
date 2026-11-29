import type { Experience } from './types'

const experience: Experience[] = [
  {
    company: 'Lloyds Technology Centre',
    role: 'Senior Data Analyst',
    period: 'Dec 2023 to Present · Hyderabad',
    desc: 'Built a Python automation that matches open job IDs to best-fit candidates by grade, top-3 core skills and secondary-skill overlap, placing new hires into the right profiles and teams. Drove enterprise Looker adoption by automating ServiceNow ticket resolution, provisioning projects and roles and triggering AD-group creation for role-based access. Cut Tableau-to-Power BI/Looker migration effort by extracting workbooks, data sources and calculations via the Tableau REST API and auto-generating Power BI data models. Owned the Tableau decommission with 2 Power Automate flows that flagged missing migration plans to workbook owners and recorded their responses in SharePoint. Rebuilt the Tableau estate in Power BI with reusable template dashboards covering 300-400 internal views by unit, location and period on a ~1.7 GB dataset bound for Microsoft Fabric. Wrote GCP BigQuery stored procedures and semantic models powering AI/Copilot dashboards with row/column-level PII security. Enforced GDPR and enterprise policy on high-confidentiality HC/PII data; ran 7B-parameter local LLMs via Model Context Protocol on VMs to eliminate data-leakage risk. Distributed ~4,000 stakeholder PDF reports by email monthly and led Agile ceremonies, Jira Align planning and Confluence architecture documentation.',
  },
  {
    company: 'Freelance HR Consultant',
    role: 'Independent Consultant',
    period: 'Mar 2022 to May 2022 · Remote',
    desc: 'Built and maintained a company HRMS on Google Sheets as an independent engagement, designing new features and troubleshooting integration.',
  },
  {
    company: 'Wicked Ride Adventure Services',
    role: 'Team Leader, QC Operations',
    period: 'Dec 2019 to Feb 2020 · Hyderabad',
    desc: 'Led quality-control operations, work-order tracking and cross-department issue escalation and resolution.',
  },
  {
    company: 'Automotive Manufacturers Pvt. Ltd.',
    role: 'Sr. HR Admin',
    period: 'Sep 2016 to Nov 2019 · Hyderabad',
    desc: 'Managed employee lifecycle processes and labor-law compliance across HR operations, the foundation that taught systems thinking before data.',
  },
]

export default experience
