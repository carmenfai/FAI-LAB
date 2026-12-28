export type Experiment = {
  no: number;
  slug: string;
  title: string; // the human quality under test
  movement: string; // the Pilates movement that tests it
  department: string; // id from departments.ts
  principle: string;
  minutes: number;
  objective: string;
  question: string;
  equipment: string[];
  preparation: string;
  method: string[];
  watch: string;
  application: string; // the prompt in section H of the report
  plate: string; // image name in /public/plates
  youtubeId?: string; // the id at the end of the YouTube link
  protocol?: boolean; // a multi-day protocol, with a baseline, daily log and retest
};
export const code = (no: number) => String(no).padStart(3, "0");

/** Starter experiments: replace the wording and lengths with your own classes. */
export const experiments: Experiment[] = [
  { no: 1, slug: "foundation", title: "The Foundation Protocol", movement: "Seven-day baseline", department: "research", principle: "Precision", minutes: 10, plate: "roll-down", protocol: true,
    objective: "Establish a baseline for physical capacity, discipline and behavioral consistency.",
    question: "What is demonstrably true about you today, before anything changes?",
    equipment: ["Mat", "Timer", "Tape measure"], preparation: "Choose the time of day you will train for all seven days, and write it in your hypothesis.",
    method: ["Day 1: record your initial observations and all four baseline measurements.", "Days 2 to 6: run any experiment from the archive for at least ten minutes, then log the day.", "Day 7: repeat the four measurements in the same order and conditions.", "Compare day 1 with day 7, then write your analysis."],
    watch: "The day you would prefer to skip. Log it either way, because an omitted day distorts the record.", application: "Which commitment outside of training would you like seven days of evidence for?" },
  { no: 2, slug: "discipline", title: "The Discipline Experiment", movement: "The Hundred", department: "behavior", principle: "Breath", minutes: 12, plate: "the-hundred",
    objective: "Examine the relationship between intentional physical effort and the development of self-discipline.",
    question: "What happens to your follow-through when the count is fixed before you begin?",
    equipment: ["Mat"], preparation: "Decide the number of breaths before you lie down, and write it in your hypothesis.",
    method: ["Curl the head and shoulders up.", "Reach the legs to a height you can hold.", "Pump the arms: five beats in, five beats out.", "Repeat for ten breaths."],
    watch: "The lower back lifting away from the mat.", application: "Where else in your life could you practice following through without relying on motivation?" },
  { no: 3, slug: "attention", title: "The Attention Experiment", movement: "Standing Roll Down", department: "research", principle: "Precision", minutes: 9, plate: "roll-down",
    objective: "Examine how closely you can observe yourself without rushing to correct what you find.",
    question: "Can you feel each vertebra move on its own?",
    equipment: ["Clear floor space"], preparation: "Stand barefoot for one minute and notice where your weight sits.",
    method: ["Stand with your weight over the whole foot.", "Nod the chin and let the head go first.", "Roll down one vertebra at a time.", "Stack back up in reverse order."],
    watch: "A flat section where several vertebrae move as one.", application: "What part of your day do you move through without noticing? What would one minute of observation show you?" },
  { no: 4, slug: "control", title: "The Control Experiment", movement: "Teaser", department: "movement", principle: "Control", minutes: 18, plate: "teaser",
    objective: "Examine the difference between strength that controls a movement and momentum that hides the lack of it.",
    question: "Can you balance on your sit bones without swinging up into it?",
    equipment: ["Mat"], preparation: "Warm up the spine and hips for five minutes.",
    method: ["Lie long with your arms overhead.", "Peel up and raise the legs together.", "Hold the V for one full breath.", "Lower one vertebra at a time."],
    watch: "Shoulders creeping toward the ears as the legs get heavy.", application: "Where are you using momentum or urgency to skip the part you haven't built yet?" },
  { no: 5, slug: "patience", title: "The Patience Experiment", movement: "Roll Up", department: "movement", principle: "Control", minutes: 14, plate: "roll-up",
    objective: "Examine what changes when you slow down at the exact point where you want to rush.",
    question: "Can you sit up without throwing your arms?",
    equipment: ["Mat"], preparation: "Lie flat for three breaths and let the back of the ribs get heavy.",
    method: ["Lie flat with the arms overhead.", "Lift the arms, then the head.", "Peel the spine off the mat.", "Reach past the toes and reverse."],
    watch: "The point where momentum becomes tempting. Slow down there.", application: "What are you currently rushing that would improve if you remained with its most difficult part?" },
  { no: 6, slug: "openness", title: "The Openness Experiment", movement: "Swan", department: "movement", principle: "Flow", minutes: 11, plate: "swan",
    objective: "Examine how much range becomes available when length comes before effort.",
    question: "Can you lengthen before you lift?",
    equipment: ["Mat"], preparation: "Lie face down and breathe into your back ribs five times.",
    method: ["Lie face down with hands under the shoulders.", "Reach the crown of the head forward.", "Press up as far as the length lasts.", "Lower with the same control."],
    watch: "The bend collecting in the lower back only.", application: "Where do you brace out of habit when there is nothing to brace against?" },
  { no: 7, slug: "composure", title: "The Composure Experiment", movement: "Single Leg Stretch", department: "movement", principle: "Centering", minutes: 10, plate: "single-leg-stretch",
    objective: "Examine your ability to keep one thing steady while everything around it changes.",
    question: "Can your torso stay still while your legs switch?",
    equipment: ["Mat"], preparation: "Rest your hands on your ribs and find the position you intend to keep.",
    method: ["Curl up and draw one knee in.", "Reach the other leg long.", "Switch legs on each breath.", "Keep the ribs where they started."],
    watch: "The torso rocking from side to side.", application: "What do you want to stay steady about this week, whatever else moves?" },
  { no: 8, slug: "honesty", title: "The Honesty Experiment", movement: "Spine Stretch", department: "identity", principle: "Breath", minutes: 8, plate: "spine-stretch",
    objective: "Examine the difference between the range you have and the range you perform.",
    question: "How far does one exhale take you when there is no one to impress?",
    equipment: ["Mat", "Folded towel to sit on, if you like"], preparation: "Sit tall against a wall for five breaths, then move away from it.",
    method: ["Sit tall with the legs apart.", "Inhale and grow taller.", "Exhale and round forward from the head.", "Stack up again to finish."],
    watch: "The pelvis tipping back as you round.", application: "Where are you describing yourself more generously, or more harshly, than your actions support?" },
  { no: 9, slug: "trust", title: "The Trust Experiment", movement: "Shoulder Bridge", department: "identity", principle: "Precision", minutes: 15, plate: "shoulder-bridge",
    objective: "Examine whether confidence arrives before the support is removed, or because it was.",
    question: "Can your hips stay level when one foot leaves the floor?",
    equipment: ["Mat"], preparation: "Hold a two-footed bridge for five breaths first.",
    method: ["Press up into a bridge.", "Shift the weight into one foot.", "Raise the other leg to the ceiling.", "Lower it without dropping the hip."],
    watch: "The hip sinking on the lifted side.", application: "What have you already given yourself reason to trust, and what still needs a trial?" },
  { no: 10, slug: "focus", title: "The Focus Experiment", movement: "Swimming", department: "research", principle: "Concentration", minutes: 9, plate: "swimming",
    objective: "Examine how long attention holds when the body has several jobs at once.",
    question: "Can you move opposite limbs and keep your head still?",
    equipment: ["Mat"], preparation: "Put your phone in another room. Record whether that was difficult.",
    method: ["Lie face down and reach long.", "Lift the arms, chest and legs.", "Flutter the opposite arm and leg.", "Breathe in for five, out for five."],
    watch: "Holding your breath.", application: "What single task deserves your full attention tomorrow, and what will you remove to give it that?" },
  { no: 11, slug: "endurance", title: "The Endurance Experiment", movement: "Leg Pull", department: "physical", principle: "Centering", minutes: 13, plate: "leg-pull",
    objective: "Examine the internal argument between the first urge to stop and the moment you stop.",
    question: "Can you lift a foot without any response from the hips?",
    equipment: ["Mat"], preparation: "Set the number of lifts per side before you begin.",
    method: ["Set up a long, straight plank.", "Lift one leg from the hip.", "Rock back through the heel.", "Set it down and switch."],
    watch: "The lower back sagging as you tire.", application: "Where do you usually stop, and is that a limit or a habit?" },
  { no: 12, slug: "consistency", title: "The Consistency Experiment", movement: "Rolling Like a Ball", department: "behavior", principle: "Flow", minutes: 7, plate: "rolling-like-a-ball",
    objective: "Examine what it takes to return to the same position deliberately, repetition after repetition.",
    question: "Can you come back to the same balance point every time?",
    equipment: ["A thick mat"], preparation: "Find your balance behind the sit bones and hold it for three breaths.",
    method: ["Balance behind the sit bones.", "Round into a tight ball.", "Roll back to the shoulder blades.", "Return to balance and stop."],
    watch: "The head touching the mat.", application: "What do you keep restarting, and what happened just before you stopped last time?" },
  { no: 13, slug: "resilience", title: "The Resilience Experiment", movement: "Jackknife", department: "physical", principle: "Concentration", minutes: 16, plate: "jackknife",
    objective: "Examine how you respond when the familiar position is turned upside down.",
    question: "Can you send your legs straight up instead of back?",
    equipment: ["Mat"], preparation: "Practice the bridge and roll over first. Skip this one if your neck is sore.",
    method: ["Lie flat with arms pressing down.", "Roll the legs overhead.", "Lift the hips toward the ceiling.", "Roll down through each vertebra."],
    watch: "Weight moving into the neck. Keep it on the shoulders.", application: "Think of a recent setback. What did it show you that success would have hidden?" },
];
