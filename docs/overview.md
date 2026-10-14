# Overview
A guided framework helping staff submit, evaluate, and track transportation technology ideas while giving leaders insights into costs, benefits, and implementation readiness.

# Personas
- **Submitter** — Staff who propose new transportation technology ideas or initiatives.
- **Governance committee** — Team that reviews, evaluates, and prioritizes submissions.
- **Executive committee** — Leaders who review budgets, benefits, and schedules for final approval.

# User Stories
- As a Submitter, I want to Submit a new technology idea so that I can begin the plan phase.
- As a Submitter, I want to Answer guided questions sequentially so that I provide complete and structured information.
- As a Submitter, I want to View a progress tracker so that I know which sections are complete or incomplete.
- As a Submitter, I want to Search a knowledge hub so that I can check existing technologies, processes, contacts, and templates.
- As a Submitter, I want to Upload documents and templates so that I can support my submission with evidence.
- As a Submitter, I want to Review my submission history so that I can track updates and past iterations.
- As a Submitter, I want to View the status of my submission so that I understand where it is in the approval workflow.
- As a Submitter, I want to Receive notifications for required actions so that I can advance my submission.
- As a Submitter, I want to Edit my responses before final submission so that I can ensure accuracy.
- As a Submitter, I want to Generate a grant-ready plan so that I can prepare for potential funding opportunities.
- As a Submitter, I want to Upload a Word or similar document at the start of a new submission so that the system can extract information and pre-fill Plan, Pilot, and Implement answers for me.
- As a Submitter, I want to Review and edit the extracted answers before they are saved as official responses so that I can ensure accuracy if the system pre-fills content from my uploaded document.
- As a Submitter, I want to Upload a document and have the system extract clean, human-readable text so that only validated content is used for pre-filling answers.
- As a Submitter, I want to Receive a prompt to upload a text-based document if my original upload cannot be cleanly read or contains garbled characters so that the submission process only continues with readable content.
- As a Submitter, I want to Have all Plan, Pilot, Implement, and Technology Submission questions gathered first and then answered one by one from validated, readable extracted text, ensuring unreadable content is never shown to users.
- As a Submitter, I want to Upload a document and ask free-form questions against that uploaded document, with answers provided in the Copilot panel, so that I can get conversational Q&A grounded strictly in the uploaded document content.
- As a Submitter, I want to Ask a free-form question against the uploaded document and receive Copilot responses that include citations pointing back to specific sections or pages of the uploaded document used to generate each answer, so that I can verify and trust the information provided.
- As a Submitter, I want to Be guided through a mandatory new submission flow that requires choosing between Check Existing Initiatives, Add a New Initiative, or Explore and Learn (Knowledge Hub) so that duplicate submissions are prevented and the correct process entry point is followed.
- As a Submitter, I want to Access a one-stop marketplace for initiatives and technologies so that I can explore, compare, and select relevant solutions in a single place.
- As a Submitter, I want to Specify required skills including Cyber Security and Data Governance so that all necessary competencies and compliance needs are evaluated for my submission.
- As a Submitter, I want to Indicate whether my submission will have a pilot phase using a clear Yes/No option so that the process is transparent and standardized.
- As a Submitter, I want to Select from three options in a framework scenario tab so that my initiative is categorized and processed according to established framework guidelines.
- As a Submitter, I want to Experience a clean, intuitive, and guided user interface for all interactions so that my submission process is streamlined and easy to navigate.
- As a Submitter, I want my full wizard answers saved to a configured SharePoint list so that submitted Plan, Pilot, Implement, and Review responses are retained outside the app.
- As a Submitter, I want to View Blueprint Assessment Output documents from SharePoint and open them directly so that I can reference generated assessment materials.
- As a Governance committee, I want to View all technology submissions so that I can review them holistically.
- As a Governance committee, I want to Drill into submission details so that I can evaluate completeness and quality.
- As a Governance committee, I want to Assess risks, benefits, and alignment so that I can determine priority.
- As a Governance committee, I want to Score or rank submissions so that I can support prioritization decisions.
- As a Governance committee, I want to Track pilot results so that I can evaluate viability, feasibility, and desirability.
- As a Governance committee, I want to Provide feedback to submitters so that I can guide improvements.
- As a Governance committee, I want to Monitor progress across phases so that I can ensure governance oversight.
- As a Governance committee, I want to View a searchable repository of all past decisions so that I can avoid duplicate efforts.
- As a Executive committee, I want to View budget needs for each submission so that I can make informed funding decisions.
- As a Executive committee, I want to View total portfolio budget so that I can assess overall financial impact.
- As a Executive committee, I want to View total benefits across all initiatives so that I can understand strategic value.
- As a Executive committee, I want to Review implementation schedules so that I can anticipate organizational impacts.
- As a Executive committee, I want to Access dashboards summarizing technologies so that I can quickly understand the pipeline.
- As a Executive committee, I want to Approve final recommendations so that initiatives can move to implementation.
# App Scopes
- **Doc gen email flow** (CopilotStudioFlows) — Generates a submission Word report and emails it automatically after submission is completed.
- **Tech decision portal** (PowerAppsCodeApp) — A guided, tax-form-style portal with AI document intake, review-first extraction, and controlled prefill of Plan, Pilot, and Implement forms.
- **Word canonicalization flow** (CopilotStudioFlows) — Converts all uploads into a clean, normalized Word document and blocks downstream processing until a readable .docx is produced.
- **Word-based extraction flow** (CopilotStudioFlows) — Extracts answers question by question strictly from the canonical Word body text, returning NOT_FOUND when content is missing.
- **Approved prefill mapper** (CopilotStudioFlows) — Writes only submitter-approved answers derived from the canonical Word document into Plan, Pilot, and Implement fields.
- **Submission guidance agent** (CopilotStudioAgent) — Guides submitters through phase-aware questions and flags gaps using only validated content from the Word document.
- **Knowledge hub agent** (CopilotStudioAgent) — Surfaces existing technologies, programs, and past decisions with citations to help avoid redundant investments.
- **Extraction review gate** (CopilotStudioFlows) — Shows per-question previews sourced only from the Word document and enforces submitter review before any prefill occurs.
- **Submitter document agent** (CopilotStudioAgent) — Provides document-grounded Q&A with citations, answering strictly from the converted Word document content.
- **Governance review agent** (CopilotStudioAgent) — Summarizes reviewed submissions and surfaces risks, benefits, and alignment to support scoring and prioritization.
- **Executive insights agent** (CopilotStudioAgent) — Delivers portfolio-level insights on budgets, benefits, schedules, and readiness using finalized submission data.
- **SharePoint submission save endpoint** (Power Automate/SharePoint) — Receives completed wizard answers as an explicit `columns` payload mapped to the AssesmentSynopsis list, including submitter metadata, Plan, Pilot, Implement, Review, and full JSON answer fields when `VITE_SHAREPOINT_SUBMISSION_SAVE_URL` is configured.
- **Blueprint documents page** (PowerAppsCodeApp) — Presents the Blueprint Assessment Outputs SharePoint library as a searchable document showcase with direct open actions.
- **Blueprint knowledge administration** (PowerAppsCodeApp) — Manages SharePoint knowledge sources and maps blueprint questions to current source records and supporting document links.
- **Submission notification flow** (CopilotStudioFlows) — Notifies users about Word conversion readiness, review requirements, approvals, and submission status changes.