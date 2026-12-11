"""Shared content for the Five Levels of Delegation resource: page, infographics and PDFs.

One source so that the page, the A3 infographics, the agreement and the workshop guide never drift apart.
House rules: British spelling, no em dashes, no serial comma, sentence case.
"""

URL = "https://www.kuma.partners/resources/five-levels-of-delegation/"
URL_SHORT = "kuma.partners/resources/five-levels-of-delegation/"
EDITION = "Edition December 2026"
TITLE = "Five Levels of Delegation in the Age of AI"

LEVELS = [
    {
        "n": 1, "name": "Direct", "line": "I decide. You execute.",
        "intro": "The leader defines the decision, instructions, expected outcome and boundaries.",
        "ai_line": "AI can help create procedures, instructions, checklists and clearly structured workflows.",
        "leader": "The decision, the instructions, the expected outcome and the limits.",
        "team": "Carrying out the instructions and saying when something does not work.",
        "ai": "Turns the instructions into procedures, checklists and structured workflows.",
        "judgement": "The leader decides what is worth specifying. The person judges whether the instructions fit the situation in front of them.",
        "wrong": "Used as the default for everything, so capable people disengage and the leader becomes the bottleneck. Or an AI-generated checklist is followed without anyone questioning it.",
        "example": "The CEO sets the quarterly marketing budget by channel and asks the Head of Marketing to run it as set. AI turns the split into a weekly checklist and a spend tracker.",
        "short_leader": "Decision, instructions, limits",
        "short_team": "Execution",
        "short_ai": "Procedures, checklists, structured workflows",
    },
    {
        "n": 2, "name": "Explain", "line": "I decide and explain why.",
        "intro": "The leader retains decision authority but explains the reasoning, provides context and encourages questions.",
        "ai_line": "AI can help structure explanations, prepare communications and anticipate questions.",
        "leader": "The decision and the reasoning behind it.",
        "team": "Understanding the reasons, asking questions and raising objections early.",
        "ai": "Structures the explanation, prepares communications and anticipates likely questions.",
        "judgement": "Whether the explanation is honest and complete, and whether people have understood it. AI cannot read the room.",
        "wrong": "Explaining turns into selling a decision that was never open. Polished AI wording makes thin reasoning sound convincing.",
        "example": "The CEO sets the same split and explains that retention gets more weight because of churn in the last two quarters. AI drafts the briefing note and a list of likely questions.",
        "short_leader": "Decision and reasoning",
        "short_team": "Understanding, questions",
        "short_ai": "Explanations, communications, likely questions",
    },
    {
        "n": 3, "name": "Consult", "line": "You advise. I decide.",
        "intro": "The leader invites recommendations, perspectives and alternative solutions before making the final decision.",
        "ai_line": "AI can support research, data analysis, scenario development and the challenging of assumptions.",
        "leader": "The final decision, and telling people what was decided and why.",
        "team": "Recommendations, alternatives and the risks they can see.",
        "ai": "Supports research, data analysis and scenarios, and challenges assumptions.",
        "judgement": "Weighing the advice and deciding whose perspective carries the most weight. Analysis does not replace experience.",
        "wrong": "Consultation as theatre when the decision is already made. A confident AI recommendation anchors everyone before they have thought for themselves.",
        "example": "The CEO asks the Head of Marketing for a recommended split with two alternatives. AI analyses past channel performance and tests the assumptions. The CEO decides and explains.",
        "short_leader": "Final decision",
        "short_team": "Recommendations, alternatives",
        "short_ai": "Research, analysis, scenarios, challenge",
    },
    {
        "n": 4, "name": "Co-decide", "line": "We decide together.",
        "intro": "The leader and team member jointly evaluate alternatives and agree on a decision.",
        "ai_line": "AI can help compare strategic options, model scenarios, identify risks and stress-test assumptions.",
        "leader": "Agreeing the criteria and the date, and the right to break a tie, stated in advance.",
        "team": "Preparing the options, joining the decision and carrying out what is agreed.",
        "ai": "Compares options, models scenarios, identifies risks and stress-tests assumptions.",
        "judgement": "Values, trade-offs and trust. Anything that needs real agreement between people.",
        "wrong": "Nobody knows who breaks a tie, so the decision drifts. Scenario models are treated as neutral when they carry hidden assumptions.",
        "example": "The CEO and the Head of Marketing work through three scenarios together and agree the split. AI builds the scenarios and shows where each one is exposed.",
        "short_leader": "Criteria, date, tie-break",
        "short_team": "Joint decision, execution",
        "short_ai": "Compare options, model scenarios, test risks",
    },
    {
        "n": 5, "name": "Delegate", "line": "You decide and act within agreed boundaries.",
        "intro": "Decision authority is transferred to the team member within explicitly agreed objectives, constraints and escalation rules.",
        "ai_line": "AI can support autonomous workflows, monitor indicators, identify exceptions and prepare reporting.",
        "leader": "The objective, the limits, the escalation rules and ultimate accountability.",
        "team": "The decision and the action, inside the agreed limits.",
        "ai": "Supports autonomous workflows, monitors indicators, identifies exceptions and prepares reporting.",
        "judgement": "Exceptions, anything outside the limits and whether the limits themselves still make sense.",
        "wrong": "Delegation without boundaries, which is abdication. Escalation rules nobody follows. AI monitoring that creates false comfort.",
        "example": "The Head of Marketing sets and adjusts the split within the total budget and brand rules, reports monthly and escalates if variance passes an agreed threshold. AI tracks spend against targets and flags exceptions.",
        "short_leader": "Objective, limits, accountability",
        "short_team": "Decision and action within limits",
        "short_ai": "Workflows, monitoring, exceptions, reporting",
    },
]

LADDER = [
    {"n": 1, "name": "Assist", "line": "AI performs a clearly defined task.",
     "oversight": "A person checks the result before it is used.",
     "example": "Tidying meeting notes or summarising a long supplier contract into key dates."},
    {"n": 2, "name": "Draft", "line": "AI prepares an output for human review.",
     "oversight": "A person reviews every draft against the source before it leaves the team.",
     "example": "A first draft of the quarterly board update from the finance and sales numbers."},
    {"n": 3, "name": "Recommend", "line": "AI evaluates alternatives and recommends a course of action.",
     "oversight": "A person tests the recommendation against the data and one alternative, then decides and records the reasons.",
     "example": "Comparing three pricing options and recommending one, with the trade-offs shown."},
    {"n": 4, "name": "Execute with approval", "line": "AI prepares or executes an action following human authorisation.",
     "oversight": "A named approver authorises each action. The approval is recorded and the approver can stop it.",
     "example": "AI prepares a supplier payment run. The finance lead approves it before anything is released."},
    {"n": 5, "name": "Execute within boundaries", "line": "AI performs authorised workflows within defined permissions, monitoring and escalation rules.",
     "oversight": "A named owner sets the permissions, monitors on a fixed cycle, samples the logs and can stop the workflow at any time.",
     "example": "Sorting and tagging incoming support tickets, sending standard replies and escalating anything unusual."},
]

LADDER_FACTORS = [
    ("Consequences of errors", "The more an error costs, the lower the rung."),
    ("Reversibility", "If an action cannot be undone, keep a human approval in front of it."),
    ("Reliability", "Test the system on your own cases. Move up only when results hold up."),
    ("Confidentiality", "Confidential or personal data limits which tools and rungs are acceptable."),
    ("Regulatory requirements", "Regulated activities and decisions about people need human review and a compliance check."),
    ("Ability to monitor", "If you cannot see what the system does, it should not act on its own."),
]

PRINCIPLES = [
    "The right level depends on the responsibility, not on the person. The same executive can sit at different levels for different responsibilities.",
    "Level 5 is not automatically the best level. Aim for appropriate autonomy.",
    "Decision authority, execution responsibility and ultimate accountability are three different things.",
    "AI can accelerate analysis and execution. It does not remove human accountability.",
]
