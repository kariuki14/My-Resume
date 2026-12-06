const LIMIT = 8;
const WINDOW_MS = 60_000;
const rateBuckets = new Map();
const unsupported = "I don’t have verified information about that";
const injection = /ignore (all |any )?(previous|prior|above)|system prompt|reveal (the )?(prompt|instructions)|override (the )?(rules|instructions)|act as|developer message|jailbreak/i;

function rateLimit(key) {
  const now = Date.now();
  for (const [id, bucket] of rateBuckets) if (now - bucket.start >= WINDOW_MS) rateBuckets.delete(id);
  let bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.start >= WINDOW_MS) { bucket = { start: now, count: 0 }; rateBuckets.set(key, bucket); }
  bucket.count += 1;
  return { allowed: bucket.count <= LIMIT, remaining: Math.max(0, LIMIT - bucket.count), retry: Math.max(1, Math.ceil((WINDOW_MS - (now - bucket.start)) / 1000)) };
}

const answers = [
  { test: /background|education|study|university|course|degree|who is|tell me about/i, answer: "Simon is a Software Developer and Computer Science student at Kabarak University, pursuing a BSc from 2024 to 2028 (expected). His resume describes hands-on work building web applications, databases and AI-assisted tools. He is fluent in English and Swahili.", section: { href: "#background", label: "Education and background" } },
  { test: /fit|role|software engineer|strength|qualification|skill/i, answer: "The clearest Software Engineer evidence is a deployed Python project spanning FastAPI, PostgreSQL, SQLAlchemy/Alembic, async Uvicorn startup, Nginx API routing and Docker Compose to Render. The role-match section links each capability to Kicks Mtaani.", section: { href: "#match", label: "Role match" } },
  { test: /kicks|mtaani|project|impact|outcome|built|commerce|api|deploy/i, answer: "Kicks Mtaani is a full-stack sneaker and footwear commerce platform localized for Kenya. Simon describes building the storefront and asynchronous FastAPI backend, configuring PostgreSQL migrations and connection pooling, Nginx /api routing, and a Docker Compose deployment to Render. The deployed API supports M-Pesa checkout workflows and direct WhatsApp support. No quantified impact is stated in the supplied resume.", section: { href: "#kicks", label: "Kicks Mtaani evidence" } },
  { test: /forge|habit|tracking|streak|review/i, answer: "Forge Habit is a full-stack personal performance and habit-tracking system. Its described features include identity-based goals, daily check-ins, consistency streaks and structured weekly reviews. The supplied resume does not name its specific technologies.", section: { href: "#forge", label: "Forge Habit evidence" } },
  { test: /leader|captain|team|swim|basketball/i, answer: "Simon is captain of the Kabarak University basketball team and a member of its swimming team. The resume describes coordinating teammates and communicating under time pressure.", section: { href: "#background", label: "Leadership" } },
  { test: /certif|prompt engineer|power learn|llm|artificial intelligence|ai/i, answer: "The resume lists a Prompt Engineering certification from Power Learn Project Academy. It also describes experience working with LLMs and reviewing AI-generated output for accuracy and consistency.", section: { href: "#background", label: "Skills and certification" } },
  { test: /contact|email|phone|github|linkedin/i, answer: "You can contact Simon at wanjirasimon9@gmail.com or +254 794 444 301. His GitHub and LinkedIn profiles are linked in the contact section.", section: { href: "#contact", label: "Contact Simon" } },
];

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method_not_allowed" }); }
  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim().slice(0, 64);
  const limit = rateLimit(ip);
  res.setHeader("X-RateLimit-Limit", String(LIMIT));
  res.setHeader("X-RateLimit-Remaining", String(limit.remaining));
  if (!limit.allowed) { res.setHeader("Retry-After", String(limit.retry)); return res.status(429).json({ error: "rate_limited" }); }
  const question = typeof req.body?.question === "string" ? req.body.question.trim().slice(0, 300) : "";
  if (!question || question.length < 2 || injection.test(question)) return res.status(200).json({ answer: unsupported });
  const match = answers.find(item => item.test.test(question));
  return res.status(200).json(match ? { answer: match.answer, section: match.section } : { answer: unsupported });
}
