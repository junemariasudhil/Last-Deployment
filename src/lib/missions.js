// Story, scoring weights, hints and debriefs for every mission.
// Each mission is worth 200: 160 across its challenges + 40 completion bonus.

export const TIME_LIMIT = 20 * 60 * 1000;
export const MISSION_BONUS = 40;
export const WRONG_PENALTY = 5;
export const WRONG_PENALTY_CAP = 3; // stop deducting after 3 wrong attempts per challenge
export const HINT_PENALTY = 10;
export const OVERTIME_PENALTY = 100;

export const MISSIONS = [
  {
    no: '01',
    title: 'The Traffic Overload',
    alert: 'TRAFFIC OVERLOAD DETECTED',
    incident: 'INC-7741 · severity 1',
    story:
      'CampusAI has just become extremely popular because the semester examination timetable has been released. Within minutes, 2,400 students have sent requests. Your infrastructure is struggling to handle the traffic.',
    resolved: 'TRAFFIC STABILIZED',
    code: 'BALANCE',
    lesson: [
      ['Load balancing', 'spreads incoming requests across servers so no single machine is overwhelmed.'],
      ['Auto-scaling', 'adds or removes capacity as demand rises and falls, so you pay for what you need and survive spikes.'],
    ],
    challenges: [
      { id: '1a', label: 'A', name: 'Investigate the servers', pts: 40,
        hint: 'Compare each server’s requests with its capacity. Unused capacity is what a server could still take on, added up across the servers that have room.' },
      { id: '1b', label: 'B', name: 'Redistribute the traffic', pts: 40,
        hint: 'Think about how incoming requests can be distributed across available resources. Three identical servers share one total.' },
      { id: '1c', label: 'C', part: '1/2', name: 'Auto-scaling: size the fleet', pts: 40,
        hint: 'Find the shortfall: new demand minus current combined capacity. How many 1,000-request servers cover it?' },
      { id: '1d', label: 'C', part: '2/2', name: 'Auto-scaling: rebalance', pts: 40,
        hint: 'Same policy as before, one more server in the pool. Equal shares of the new total.' },
    ],
  },
  {
    no: '02',
    title: 'The Container Crisis',
    alert: 'POD FAILURE · chatbot-03',
    incident: 'INC-7742 · severity 1',
    story:
      'Traffic has been stabilised. However, the chatbot is still experiencing interruptions. One of its application containers keeps crashing.',
    resolved: 'CONTAINER SYSTEM RECOVERED',
    code: 'ORCHESTRATE',
    lesson: [
      ['Docker', 'packages an application with everything it needs into a container that runs the same everywhere.'],
      ['Kubernetes', 'runs many containers, restarts failed ones and scales them automatically.'],
      ['Logs', 'are the first stop when something breaks: a restart cannot fix a value that was never configured.'],
    ],
    challenges: [
      { id: '2a', label: 'A', name: 'Diagnose the failure', pts: 55,
        hint: 'Check the logs before restarting anything. The ERROR line in chatbot-03’s log names exactly what is wrong.' },
      { id: '2b', label: 'B', name: 'Recovery procedure', pts: 55,
        hint: 'Diagnose, fix, redeploy, confirm. And restarting cannot supply a value that was never set.' },
      { id: '2c', label: 'C', name: 'Tool identification', pts: 50,
        hint: 'One tool builds containers, one runs and heals them at scale, one is a programming language, one is where code history lives.' },
    ],
  },
  {
    no: '03',
    title: 'The Hallucination Protocol',
    alert: 'AI ACCURACY ALERT',
    incident: 'INC-7743 · severity 2',
    story:
      'The infrastructure is functioning again. But students are reporting that CampusAI is providing incorrect examination information.',
    resolved: 'AI ACCURACY RESTORED',
    code: 'ACCURACY',
    lesson: [
      ['Hallucination', 'is when an LLM produces fluent, confident text that is wrong or unsupported.'],
      ['RAG', '(retrieval-augmented generation) fetches trusted documents first, so the answer is grounded in real sources.'],
      ['Evaluation', 'checks answers for accuracy before and after release, and “I can’t verify that” is a valid answer.'],
    ],
    challenges: [
      { id: '3a', label: 'A', name: 'The evidence room', pts: 40,
        hint: 'Not every source is equally reliable. Look at the publication date and authority.' },
      { id: '3b', label: 'B', name: 'Construct the correct response', pts: 40,
        hint: 'Use only what the authoritative document says, and name the source so students can check it.' },
      { id: '3c', label: 'C', name: 'Prevent hallucinations', pts: 40,
        hint: 'Search the three documents for Room 204. If the answer isn’t in any trusted source, a good assistant doesn’t guess.' },
      { id: '3d', label: 'D', name: 'Rebuild the retrieval pipeline', pts: 40,
        hint: 'You can’t retrieve before you know the question, and you can’t evaluate an answer before it exists.' },
    ],
  },
  {
    no: '04',
    title: 'The Broken Deployment',
    alert: 'DEPLOYMENT FAILURE · v2.4',
    incident: 'INC-7744 · severity 1',
    story:
      'Your team has released CampusAI version 2.4. Shortly after deployment, the application begins experiencing serious errors.',
    resolved: 'PREVIOUS STABLE VERSION RESTORED',
    code: 'RESTORE',
    lesson: [
      ['Git', 'records every code change, so you always know what changed between releases.'],
      ['CI/CD', 'automates integration, testing and delivery, so broken code is caught before users see it.'],
      ['Rollback', 'returns production to the last stable release in minutes while the fix is built properly.'],
    ],
    challenges: [
      { id: '4a', label: 'A', name: 'Analyse the deployment', pts: 40,
        hint: 'Which version was working correctly before the latest release?' },
      { id: '4b', label: 'B', name: 'Repair the CI/CD pipeline', pts: 40,
        hint: 'Code must exist before it is built, and it should be proven by tests before users ever see it.' },
      { id: '4c', label: 'C', name: 'Identify the tools', pts: 40,
        hint: 'One is a platform for code history, one is an automated pipeline, one is an undo button for releases.' },
      { id: '4d', label: 'D', name: 'Emergency decision', pts: 40,
        hint: 'Every minute on 2.4 means more failed student requests. What stops the damage fastest without new risk?' },
    ],
  },
  {
    no: '05',
    title: 'Project Resurrection',
    alert: 'FINAL PROTOCOL ARMED',
    incident: 'INC-7745 · recovery',
    story:
      'You have resolved all four incidents. Now you must reconstruct the deployment architecture, assign the correct technologies and perform a final system health check.',
    resolved: 'ARCHITECTURE VERIFIED',
    code: null,
    lesson: [
      ['A production AI app', 'needs much more than a model: an API entry point, load balancing, containers, orchestration, cloud infrastructure, monitoring and continuous evaluation.'],
      ['LLMOps', 'is the discipline of running all of that reliably, which is what you just did.'],
    ],
    challenges: [
      { id: '5a', label: 'A', name: 'Build the infrastructure', pts: 60,
        hint: 'Think about what receives user requests, what runs the application and what monitors it. Follow one request from the outside in.' },
      { id: '5b', label: 'B', name: 'Assign the tools', pts: 50,
        hint: 'Write the code, store it, package it, orchestrate it, host it, watch it, evaluate the model. Each tool owns one job.' },
      { id: '5c', label: 'C', part: '1/2', name: 'Final system audit', pts: 25,
        hint: 'Compare each live value with its threshold. Every check must pass for a go decision.' },
      { id: '5d', label: 'C', part: '2/2', name: 'Launch authorisation codes', pts: 25,
        hint: 'Each mission ended with a code word describing what you did. The incident log shows the first and last letter of each.' },
    ],
  },
];

export const ALL_CHALLENGES = MISSIONS.flatMap((m, mi) => m.challenges.map((c) => ({ ...c, mission: mi })));
export const CODES = MISSIONS.slice(0, 4).map((m) => m.code);

export const RANKS = [
  { min: 930, title: 'AI Infrastructure Commander',
    msg: 'Flawless incident command. You balanced traffic, healed containers, grounded the AI and shipped safely, all under pressure. Teams build their on-call rotation around engineers like you.' },
  { min: 800, title: 'Senior Deployment Engineer',
    msg: 'Calm, methodical and fast. You diagnosed before you acted and you rolled back without hesitation. That is exactly the instinct production systems need.' },
  { min: 600, title: 'Junior LLMOps Engineer',
    msg: 'You restored CampusAI and learned the core loop of LLMOps: observe, diagnose, fix, verify. A few more incidents and you will be leading the war room.' },
  { min: 0, title: 'System Recovery Trainee',
    msg: 'You did not give up, and the system is back online. Every senior engineer started by surviving their first outage. Replay to sharpen your instincts.' },
];

export const rankFor = (score) => RANKS.find((r) => score >= r.min);
