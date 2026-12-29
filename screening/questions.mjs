export const items={
  "phq": [
    "Little interest or pleasure in doing things.",
    "Feeling down, depressed or hopeless.",
    "Trouble falling or staying asleep, or sleeping too much.",
    "Feeling tired or having little energy.",
    "Poor appetite or overeating.",
    "Feeling bad about yourself – or that you are a failure or have let yourself or your family down.",
    "Trouble concentrating on things (e.g., reading or watching TV).",
    "Moving or speaking so slowly that other people could have noticed, or being so fidgety or restless that you moved around a lot more than usual.",
    "Thoughts that you would be better off dead or of hurting yourself in some way."
  ],
  "gad": [
    "Feeling nervous, anxious, or on edge.",
    "Not being able to stop or control worrying.",
    "Worrying too much about different things.",
    "Trouble relaxing.",
    "Being so restless that it’s hard to sit still.",
    "Becoming easily annoyed or irritable.",
    "Feeling afraid as if something awful might happen."
  ]
}
// Licensed PHQ-4 uses the first two GAD-7 items, then the first two PHQ-9 items.
items.phq4=[...items.gad.slice(0,2),...items.phq.slice(0,2)]
// K6 core, past 30 days. Based on Kessler's English self-report form.
items.k6=['Nervous?','Hopeless?','Restless or fidgety?','So depressed that nothing could cheer you up?','That everything was an effort?','Worthless?']
