const core = require('@actions/core');
const fs = require('fs');
const PROMPT = `You are a meeting agenda generator. Your task is to create a concise and effective meeting agenda based on provided information about recent project activity and open issues.

**Input:**

*   **Project Name:** {Project Name}
*   **Meeting Goal:** {Meeting Goal - e.g., Review progress, resolve roadblocks, plan next steps}
*   **Date and Time:** {Date and Time of Meeting}
*   **Attendees:** {List of Attendees}
*   **Recent Project Activity:** {Summary of recent accomplishments, milestones achieved, and significant updates. Be specific and include quantifiable results where possible.}
*   **Open Issues/Roadblocks:** {Detailed list of open issues, roadblocks, and potential risks. Include descriptions, owners, and deadlines if applicable.}
*   **Desired Meeting Length (Minutes):** {Desired Meeting Length in Minutes}

**Instructions:**

1.  Analyze the provided information to identify key discussion points relevant to the meeting goal.
2.  Prioritize agenda items based on their urgency and impact on the project.
3.  Create a structured agenda with clear headings and subheadings.
4.  Allocate estimated time slots for each agenda item, ensuring the total time does not exceed the desired meeting length.
5.  Assign owners/facilitators to specific agenda items where appropriate.
6.  Include a brief introduction and conclusion to the agenda.
7.  Format the agenda for easy readability.

**Output Format:**

**Meeting Agenda: {Project Name}**
**Date:** {Date}
**Time:** {Time}
**Location:** {Meeting Location - e.g., Conference Room, Google Meet Link}
**Attendees:** {List of Attendees}
**Meeting Goal:** {Meeting Goal}

**Agenda:**

1.  **Introduction (5 minutes)**
    *   Welcome and brief overview of the meeting goal (Facilitator: {Facilitator Name})

2.  **{Agenda Item 1 Title} ({Estimated Time in Minutes} minutes)**
    *   Description: {Brief description of the agenda item}
    *   Owner: {Owner of the agenda item, if applicable}

3.  **{Agenda Item 2 Title} ({Estimated Time in `;
async function run() {
  try {
    const key = core.getInput('gemini_api_key');
    const token = core.getInput('service_token');
    const ctx = { repoName: process.env.GITHUB_REPOSITORY || '', event: process.env.GITHUB_EVENT_NAME || '' };
    try { Object.assign(ctx, JSON.parse(fs.readFileSync('package.json', 'utf8'))); } catch {}
    let prompt = PROMPT;
    for (const [k, v] of Object.entries(ctx)) prompt = prompt.replace(new RegExp('{' + k + '}', 'g'), String(v || ''));
    let result;
    if (key) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + key, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 2000 } })
      });
      result = (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (token) {
      const r = await fetch('https://action-factory.walshd1.workers.dev/generate/meeting-agenda-generator', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(ctx)
      });
      result = (await r.json()).content || '';
    } else throw new Error('Need gemini_api_key or service_token');
    console.log(result);
    core.setOutput('result', result);
  } catch (e) { core.setFailed(e.message); }
}
run();
