export const SCENARIOS = [
  {
    id: 'placement-project',
    category: 'Campus Placement',
    title: 'Explain Final-Year Project (Non-Technical)',
    prompt: 'Explain your final-year project to a non-technical US client or hiring manager in 45 seconds.',
    targetSec: 45,
    roleFocus: 'Lead with what problem it solves and the outcome before naming frameworks.',
    sampleRaw:
      'So basically hi sir, actually my final year project is on campus clinic queue management. Matlab in our college students wait for 45 minutes so toh we built like a web app using React and Node and basically it sends SMS alerts so waiting time dropped by 60 percent.',
    sampleClean:
      'My final-year project is a campus clinic queue management web app built with React and Node. It sends SMS alerts to students, which reduced clinic waiting time from 45 minutes by 60 percent.',
  },
  {
    id: 'client-standup',
    category: 'US Client Standup',
    title: 'Daily Standup Update With Blocker',
    prompt: 'Give your 45-second status update on a delayed payment API integration and your next step.',
    targetSec: 45,
    roleFocus: 'Metric-first: state what shipped, exact blocker, and revised ETA in first 5 seconds.',
    sampleRaw:
      'Good morning everyone, umm actually yesterday I was working on the Razorpay webhook handler. Toh basically there was a signature mismatch error in staging, matlab I am checking the secret key rotation today and by 4 PM IST I will push the fix.',
    sampleClean:
      'Yesterday I worked on the Razorpay webhook handler. It is blocked in staging due to a signature mismatch error. I am verifying the secret key rotation today and will push the fix by 4 PM IST.',
  },
  {
    id: 'hr-conflict',
    category: 'HR Behavioral',
    title: 'Tell Me About a Production or Team Bug',
    prompt: 'Describe a time a feature broke right before a deadline and how you resolved it (STAR).',
    targetSec: 45,
    roleFocus: 'Structured STAR: 1 sentence Situation, 2 sentences Action, 1 measurable Result.',
    sampleRaw:
      'Actually during my internship, like two hours before demo, our dashboard API started timing out. Yaar everyone panicked, toh I checked the Postgres query logs, added a composite index on user_id, and basically latency went from 4 seconds to 180 milliseconds.',
    sampleClean:
      'During my internship, two hours before a demo, our dashboard API started timing out. I inspected the Postgres query logs, added a composite index on user_id, and cut latency from 4 seconds to 180 milliseconds.',
  },
];
