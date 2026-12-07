# Section-based questionnaire wizard

## Change scope - updated - updated -updated


- Replace the current `/submit` long questionnaire with a guided section-based wizard.
- Keep the existing SharePoint-backed saved-record selector and Refresh behavior, but present loaded answers inside the wizard sections instead of one long form.
- Keep existing final submission behavior so answers are written only after Final Submit.

## Data source

- Use the SharePoint-backed `BlueprintQuestions` list as the live question-bank signal, reading `QuestionID` and `QuestionDescription` in question order.
- Keep `DecisionFrameworkQuestions` as the complete 78-answer record and submission schema because it contains the full destination field mapping.
- Keep the hard-coded 78-question metadata as the rendering fallback until the live question bank exposes complete type, required, option, and section metadata.
- Show the active live-question count on `/submit` so users can confirm that the updated question bank is connected.

## Section structure

- Problem Statement: questions 1–7.
- Solution Overview: questions 8–26.
- Technology Components: questions 27–35.
- Compliance & Alignment: questions 36–48.
- Data & Cybersecurity: questions 49–55.
- Performance Metrics: questions 56–61.
- Staffing & Operations: questions 62–71.
- Delivery Model & Revenue: questions 72–77.
- Risk & Implementation: questions 78–80.
- Review & Submit: final review screen after all question sections.

## User experience

- Show only one section at a time on `/submit`.
- Use the section name as the main page title.
- Show progress such as “Section 2 of 9” and “15 of 80 answered.”
- Add Previous and Next navigation between sections.
- Preserve answers when moving backward or forward.
- Auto-save answers locally whenever the user changes section.
- Validate required questions before allowing Next.
- Show completion status and answered counts throughout the wizard.

## Question rendering

- Render Text, Multiline Text, and Number answers with appropriate inputs.
- Render Choice, Multi-Select Choice, and Yes/No answers as clickable option buttons.
- Only show questions belonging to the active section.
- Keep previously populated answers editable before final submission.

## Review & Submit

- Display all answers grouped by section.
- Allow users to jump back to any section to edit answers.
- Show answered/missing counts per section.
- Submit all answers only when the user clicks Final Submit.
- Navigate to the existing confirmation screen after successful final submit.

## What stays the same

- Existing app route remains `/submit`.
- Existing user-facing Refresh label stays as Refresh.
- Existing saved record title dropdown remains available.
- Existing SharePoint save service remains the submission destination.
- Existing confirmation page remains the post-submit destination.
