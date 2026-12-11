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
        "n": 1, "name": "Direct", "line": "I decide. You carry it out.",
        "intro": "The leader decides and gives clear instructions, the expected outcome and the limits.",
        "ai_line": "AI could prepare checklists, procedures and trackers.",
        "leader": "Decides the marketing budget split and gives clear instructions.",
        "team": "Implements the split and raises questions.",
        "ai": "Prepares a checklist or tracks spending.",
        "judgement": "The leader chooses the allocation.",
        "wrong": "Expecting initiative whilst withholding authority.",
        "short_leader": "Decision, instructions, limits",
        "short_team": "Carrying out the work",
        "short_ai": "Checklists, procedures, trackers",
    },
    {
        "n": 2, "name": "Explain", "line": "I decide and explain why.",
        "intro": "The leader decides and explains the reasoning, so that people understand the context.",
        "ai_line": "AI could summarise the rationale or prepare supporting figures.",
        "leader": "Decides the split and explains the reasoning.",
        "team": "Asks questions and carries it out.",
        "ai": "Summarises the rationale or prepares supporting figures.",
        "judgement": "The leader owns the decision.",
        "wrong": "Treating explanation as consultation.",
        "short_leader": "Decision and reasoning",
        "short_team": "Questions, carrying out the work",
        "short_ai": "Summaries, supporting figures",
    },
    {
        "n": 3, "name": "Consult", "line": "I ask for your views, then decide.",
        "intro": "The leader asks for options and views, then makes the final decision.",
        "ai_line": "AI could compare scenarios and test assumptions.",
        "leader": "Asks for options and makes the final decision.",
        "team": "Researches and recommends a split.",
        "ai": "Compares scenarios and tests assumptions.",
        "judgement": "The leader weighs the trade-offs.",
        "wrong": "Asking for views after the decision is already settled.",
        "short_leader": "Final decision",
        "short_team": "Research, recommendation",
        "short_ai": "Scenarios, tested assumptions",
    },
    {
        "n": 4, "name": "Co-decide", "line": "We decide together.",
        "intro": "The leader and the team member decide together and agree in advance how disagreements are resolved.",
        "ai_line": "AI could compare options and model risks.",
        "leader": "Agrees the allocation together with the colleague and defines how disagreements are resolved.",
        "team": "Agrees the allocation together with the leader.",
        "ai": "Compares options and models risks.",
        "judgement": "Both discuss the trade-offs.",
        "wrong": "Unclear authority when agreement cannot be reached.",
        "short_leader": "Shared decision, tie-break rule",
        "short_team": "Shared decision",
        "short_ai": "Options compared, risks modelled",
    },
    {
        "n": 5, "name": "Delegate", "line": "You decide within agreed limits.",
        "intro": "The decision moves to the team member, within limits that are agreed in advance.",
        "ai_line": "AI could track activity and flag exceptions.",
        "leader": "Agrees the total budget, brand rules and escalation thresholds.",
        "team": "Decides and adjusts the split within those limits.",
        "ai": "Tracks spend and flags exceptions.",
        "judgement": "The colleague decides within their authority. Exceptions are escalated.",
        "wrong": "Taking back decisions simply because you would have made them differently.",
        "short_leader": "Limits, escalation, accountability",
        "short_team": "Decision within limits",
        "short_ai": "Tracking, flagged exceptions",
    },
]

LEVELS_NOTE = "All examples are illustrative. AI uses shown are possibilities, not automatic entitlements attached to each human level."

LADDER = [
    {"n": 1, "name": "Assist", "line": "AI helps with part of the work.",
     "oversight": "A person checks the result before it is used.",
     "example": "Tidying meeting notes or summarising a long supplier contract into key dates."},
    {"n": 2, "name": "Draft", "line": "AI prepares a proposed deliverable.",
     "oversight": "A person approves the draft against the source before it leaves the team.",
     "example": "A first draft of the quarterly board update from the finance and sales numbers."},
    {"n": 3, "name": "Recommend", "line": "AI compares options.",
     "oversight": "A person makes the decision, tests the recommendation against the data and records the reasons.",
     "example": "Comparing three pricing options and recommending one, with the trade-offs shown."},
    {"n": 4, "name": "Act with approval", "line": "AI acts only after a person authorises the action.",
     "oversight": "A named person approves each specific action. The approval is recorded and the approver can stop it.",
     "example": "AI prepares a supplier payment run. The finance lead approves it before anything is released."},
    {"n": 5, "name": "Act within agreed limits", "line": "AI acts independently within permissions. People monitor and intervene.",
     "oversight": "A named owner sets the permissions, monitors regularly, samples the logs and can stop the workflow at any time.",
     "example": "Sending approved standard replies and escalating anything unusual."},
]

LADDER_INTRO = ("How much freedom should AI have to act? This is a separate decision from how much authority you give a colleague. "
                "A finance director may have full authority over a responsibility whilst AI only prepares a draft.")
LADDER_HOW = ("Consider the consequences of errors, reversibility, proven reliability, confidentiality, legal requirements, "
              "permissions and the ability to monitor and stop the system.")
LADDER_RULE = "The more freedom we give AI to act, the clearer its limits need to be."
LADDER_STATUS = ("This is a proposed practical Kuma Partners framework, not a scientifically validated assessment. "
                 "Where AI use is not appropriate, choose no AI.")

LADDER_FACTORS = [
    ("Consequences of errors", "The more an error costs, the lower the level."),
    ("Reversibility", "If an action cannot be undone, keep a human approval in front of it."),
    ("Proven reliability", "Test the system on your own cases. Move up only when results hold up."),
    ("Confidentiality", "Confidential or personal data limits which tools and levels are acceptable."),
    ("Legal requirements", "Regulated activities and decisions about people need human review and a compliance check."),
    ("Permissions", "Give AI only the access it needs for the task."),
    ("Ability to monitor and stop", "If you cannot see what the system does or stop it, it should not act on its own."),
]

LOOP_STEPS = [
    ("An unclear request", "The outcome, authority or limits are left implicit."),
    ("Different interpretations", "The colleague makes assumptions or waits for guidance."),
    ("Disappointment", "The result differs from what the leader expected."),
    ("More control", "The leader takes decisions back. The colleague waits."),
]
LOOP_BREAK = "Break the loop: agree the outcome, check understanding, give authority and review together."
LOOP_CAPTION = ("The delegation loop: unclear expectations can lead to rework and greater dependence on the leader. "
                "A better conversation can interrupt the pattern.")
LOOP_NOTE = "A proposed coaching model, not a validated causal model. Not every failure follows this pattern."

PROMPTS = [
    ("Purpose", "Did I explain why this matters?"),
    ("Outcome", "Did we agree what success looks like?"),
    ("Authority", "Did I make clear what they can decide?"),
    ("Support", "Do they have the time, skills and information?"),
    ("Understanding", "Did I ask them to explain their understanding in their own words?"),
    ("Trust", "Can they challenge the brief or tell me something is going wrong?"),
]

WORKSHOP = [
    ("0 to 10 min", "A delegation that did not work", "Individually, identify a recent delegation that did not work. What was unclear, what authority was missing and what support was available?"),
    ("10 to 20 min", "Request and understanding", "In pairs, compare the original request with what the recipient understood. Avoid naming or blaming absent colleagues."),
    ("20 to 30 min", "The two frameworks", "Introduce the five human levels and the separate AI ladder."),
    ("30 to 45 min", "Choose a real responsibility", "Choose one real responsibility per pair. Agree the appropriate human and AI levels using the decision tool."),
    ("45 to 55 min", "Agreement and conversation", "Complete the delegation agreement and practise the conversation."),
    ("55 to 60 min", "Commitments", "Each participant names one conversation they will hold and agrees a review date."),
]
WORKSHOP_NOTE = ("Do not treat clarity as the only cause of underperformance. Explore capability, resources, conflicting priorities and "
                 "organisational constraints. The aim is to change a real working arrangement, not to label people.")

AGREEMENT_FIELDS = [
    "Responsibility", "Why it matters", "Agreed outcome and deadline", "Success indicators", "Named decision-maker",
    "Human delegation level", "Decisions retained by the leader", "Decisions transferred", "Resources and support",
    "AI level, or no AI", "Approved tools and data", "Actions requiring approval", "Escalation triggers", "Review date",
    "The colleague's understanding, in their own words", "Unresolved questions", "Agreement by both parties",
]

PRINCIPLES = [
    "The right level depends on the responsibility, not on the person.",
    "Level 5 is not automatically the best level.",
    "Decision authority, responsibility for carrying out the work and ultimate accountability are three different things.",
    "AI can accelerate analysis and action. It does not remove human accountability.",
]
