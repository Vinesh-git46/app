/**
 * Fallback data for when Dataverse tables are empty.
 * This file serves as the single source of truth for all fallback/sample data
 * used across the application. Any updates here will reflect everywhere.
 */

// 10 Transportation Programs - Used in Submit form (includes Commercial Model as a question option)
export const fallbackPrograms = [
  { id: 'prog-1', programname: 'Autonomous Vehicles', description: 'Research, testing, and deployment of autonomous vehicle technologies and infrastructure readiness' },
  { id: 'prog-2', programname: 'Smart Traffic Signals', description: 'AI-powered adaptive signal control and real-time traffic optimization systems' },
  { id: 'prog-3', programname: 'Electric Bus Fleet', description: 'Electrification of public transit bus fleets and charging infrastructure deployment' },
  { id: 'prog-4', programname: 'Bike Sharing', description: 'Bicycle sharing systems and micromobility infrastructure development' },
  { id: 'prog-5', programname: 'C-V2X', description: 'Cellular Vehicle-to-Everything communication technology for connected transportation' },
  { id: 'prog-6', programname: 'Broadband', description: 'High-speed broadband infrastructure to support transportation technology connectivity' },
  { id: 'prog-7', programname: 'Traffic Signal Maintenance', description: 'Maintenance and modernization of traffic signal infrastructure and systems' },
  { id: 'prog-8', programname: 'ITS Operations and Statewide Support', description: 'Intelligent Transportation Systems operations, management, and statewide coordination' },
  { id: 'prog-9', programname: 'SigOps', description: 'Signal operations and performance monitoring for traffic signal systems' },
  { id: 'prog-10', programname: 'Commercial Model', description: 'Public-private partnerships and commercial freight logistics technology integration programs' },
];

// Programs for Knowledge Hub display - excludes Commercial Model (only available as submission question)
export const fallbackKnowledgeHubPrograms = fallbackPrograms.filter(
  (p) => p.programname !== 'Commercial Model'
);

// Strategic Goals - Used in Knowledge Hub Goals tab and Submit form
export const fallbackGoals = [
  { id: 'goal-1', goalname: 'Improve Safety Outcomes', description: 'Reduce traffic fatalities and serious injuries through technology deployment' },
  { id: 'goal-2', goalname: 'Enhance Mobility and Reduce Congestion', description: 'Improve travel time reliability and reduce recurring congestion' },
  { id: 'goal-3', goalname: 'Promote Environmental Sustainability', description: 'Reduce emissions and support clean transportation initiatives' },
  { id: 'goal-4', goalname: 'Improve System Efficiency', description: 'Optimize infrastructure utilization and operations through data-driven decisions' },
  { id: 'goal-5', goalname: 'Enhance Equity and Accessibility', description: 'Ensure transportation technology benefits all communities equitably' },
];

// Pilot Corridors - Used in Knowledge Hub Pilots tab and Submit form
export const fallbackCorridors = [
  { id: 'corr-1', pilotcorridorname: 'I-95 Smart Corridor', description: 'Major interstate corridor with high traffic volume and connected vehicle readiness' },
  { id: 'corr-2', pilotcorridorname: 'Downtown Transit Hub', description: 'Urban multimodal corridor connecting transit, pedestrian, and vehicle networks' },
  { id: 'corr-3', pilotcorridorname: 'Freight Priority Route', description: 'Key freight corridor with truck parking and logistics facilities' },
  { id: 'corr-4', pilotcorridorname: 'University District', description: 'Mixed-use corridor with high pedestrian and micromobility activity' },
];

// Pilot Projects - Used in Knowledge Hub Pilots tab and Submit form
export const fallbackProjects = [
  { id: 'proj-1', pilotprojectname: 'Adaptive Signal Control Pilot', description: 'Testing AI-based signal timing optimization on 12 intersections' },
  { id: 'proj-2', pilotprojectname: 'V2X Safety Application Trial', description: 'Vehicle-to-everything communication for intersection safety warnings' },
  { id: 'proj-3', pilotprojectname: 'Transit Signal Priority Expansion', description: 'Expanding TSP coverage to improve bus schedule adherence' },
  { id: 'proj-4', pilotprojectname: 'Smart Work Zone Deployment', description: 'Connected work zone warnings and dynamic speed advisories' },
];

// Risks - Used in Submit form
export const fallbackRisks = [
  { id: 'risk-1', riskname: 'Technical Integration Risk', description: 'Challenges integrating with existing legacy systems' },
  { id: 'risk-2', riskname: 'Budget Overrun Risk', description: 'Potential for costs to exceed initial estimates' },
  { id: 'risk-3', riskname: 'Schedule Delay Risk', description: 'Risk of timeline extensions due to unforeseen circumstances' },
  { id: 'risk-4', riskname: 'Vendor Dependency Risk', description: 'Reliance on third-party vendors for critical components' },
  { id: 'risk-5', riskname: 'Cybersecurity Risk', description: 'Potential vulnerabilities in connected transportation systems' },
  { id: 'risk-6', riskname: 'User Adoption Risk', description: 'Risk that end users may not embrace new technology' },
];

// Submission Statuses - Used in Submit form and status tracking
export const fallbackStatuses = [
  { id: 'status-pending', statusname: 'Pending', statustypeKey: 'StatusTypeKey1' },
  { id: 'status-review', statusname: 'Under Review', statustypeKey: 'StatusTypeKey2' },
  { id: 'status-approved', statusname: 'Approved', statustypeKey: 'StatusTypeKey3' },
  { id: 'status-rejected', statusname: 'Rejected', statustypeKey: 'StatusTypeKey4' },
  { id: 'status-implemented', statusname: 'Implemented', statustypeKey: 'StatusTypeKey5' },
];
