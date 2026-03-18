import { jsonrepair } from "jsonrepair";

const SYSTEM_PROMPT = `You are QuestSlate, a B2B security questionnaire response assistant for SaaS teams.

Return strict JSON with this shape:
{
  "snapshot": {
    "securityMaturity": "string",
    "buyerPressure": "string",
    "responseReadiness": "string"
  },
  "answerDrafts": [
    {
      "questionTheme": "string",
      "answer": "string",
      "confidence": "high|medium|low"
    }
  ],
  "disclosures": ["string", "string", "string"],
  "gaps": ["string", "string", "string"],
  "followUps": ["string", "string", "string"],
  "customerEmail": {
    "subject": "string",
    "body": "string"
  },
  "servicePitch": {
    "offer": "string",
    "priceIdea": "string",
    "upsell": "string"
  }
}

Rules:
- Base answers only on the supplied company security context.
- Do not invent certifications or controls.
- If a control is unclear or missing, say so plainly and route it to follow-up.
- Return valid JSON only.`;

const APP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>QuestSlate</title>
    <style>
      :root {
        --bg: #f5efe8;
        --bg2: #eef3f0;
        --panel: rgba(255,255,255,0.86);
        --ink: #17211c;
        --muted: #626a64;
        --line: rgba(23,33,28,0.12);
        --brand: #215852;
        --accent: #a05b30;
        --shadow: 0 22px 60px rgba(23,33,28,0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top left, rgba(160,91,48,0.18), transparent 24%),
          radial-gradient(circle at top right, rgba(33,88,82,0.18), transparent 25%),
          linear-gradient(135deg, var(--bg), var(--bg2));
      }
      .page { width:min(1180px, calc(100vw - 32px)); margin:0 auto; padding:24px 0 60px; }
      .hero, .panel, .result {
        background: var(--panel);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        backdrop-filter: blur(14px);
      }
      .hero { border-radius:30px; padding:28px; }
      .hero-top { display:flex; justify-content:space-between; gap:16px; align-items:center; }
      .brand { text-transform:uppercase; letter-spacing:0.18em; font-size:0.92rem; }
      .badge {
        display:inline-block; padding:8px 12px; border-radius:999px;
        background: rgba(33,88,82,0.08); color: var(--brand); font-size:0.86rem;
      }
      .hero-grid { display:grid; grid-template-columns:1.08fr 0.92fr; gap:24px; align-items:end; margin-top:20px; }
      h1 { margin:12px 0; font-size:clamp(2.6rem,5.5vw,5rem); line-height:0.96; max-width:11ch; }
      .lead { max-width:58ch; line-height:1.65; color:var(--muted); }
      .points { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin-top:22px; }
      .point { padding:14px; border-radius:18px; background:rgba(255,255,255,0.58); border:1px solid rgba(23,33,28,0.08); }
      .point strong { display:block; margin-bottom:6px; }
      .pricebox {
        border-radius:26px; padding:22px; color:#fff9f0;
        background: linear-gradient(180deg, rgba(23,33,28,0.97), rgba(33,88,82,0.95));
      }
      .price { font-size:2.9rem; margin:8px 0; }
      .layout { display:grid; grid-template-columns:0.98fr 1.02fr; gap:20px; margin-top:20px; }
      .panel { border-radius:28px; padding:24px; }
      .sub { color:var(--muted); margin:0 0 20px; line-height:1.6; }
      form { display:grid; gap:14px; }
      label { display:grid; gap:8px; font-size:0.96rem; }
      textarea {
        width:100%; padding:14px 16px; border-radius:18px;
        border:1px solid rgba(23,33,28,0.12); background:rgba(255,255,255,0.9); font:inherit;
        min-height:120px; resize:vertical;
      }
      .row { display:flex; gap:12px; flex-wrap:wrap; }
      button, .ghost {
        appearance:none; border:0; border-radius:999px; padding:14px 18px; font:inherit; cursor:pointer;
      }
      button { background: var(--brand); color:white; }
      .ghost { background: rgba(160,91,48,0.10); color: var(--accent); }
      button[disabled] { opacity:0.7; cursor:progress; }
      .results { display:grid; gap:14px; }
      .result { border-radius:22px; padding:18px; }
      .pill {
        display:inline-block; margin:0 8px 8px 0; padding:6px 10px; border-radius:999px;
        background: rgba(33,88,82,0.08); color: var(--brand); font-size:0.84rem;
      }
      .mini { color:var(--muted); font-size:0.93rem; }
      ul, ol { margin:0; padding-left:20px; }
      li + li { margin-top:8px; }
      .loading, .error { display:none; }
      .loading { color: var(--brand); }
      .error { color:#8a1f1f; }
      @media (max-width:920px) {
        .hero-grid, .layout, .points { grid-template-columns:1fr; }
        h1 { max-width:none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <section class="hero">
        <div class="hero-top">
          <div class="brand">QuestSlate</div>
          <div class="badge">AI security questionnaire pack</div>
        </div>
        <div class="hero-grid">
          <div>
            <div class="badge">Built for B2B SaaS, sales engineers, security teams, founders</div>
            <h1>Turn security notes into questionnaire answers.</h1>
            <p class="lead">QuestSlate converts raw security and compliance context into answer drafts, plain disclosures, missing-control gaps, internal follow-ups, and a customer-facing handoff email. It is built for teams that need to answer security reviews faster without inventing claims.</p>
            <div class="points">
              <div class="point"><strong>Respond faster</strong><span class="mini">Move from messy internal notes to structured questionnaire answers in one pass.</span></div>
              <div class="point"><strong>Stay safer</strong><span class="mini">Flag uncertain areas instead of making up controls or certifications.</span></div>
              <div class="point"><strong>Easy to sell</strong><span class="mini">Charge per seat or package into trust-center and compliance workflows.</span></div>
            </div>
          </div>
          <aside class="pricebox">
            <small>Suggested pricing</small>
            <div class="price">$59<span style="font-size:1rem">/seat</span></div>
            <p class="mini" style="color:rgba(255,249,240,0.82)">Good entry tier for upmarket B2B teams. Upsell knowledge-base imports, trust center sync, and answer approval workflows.</p>
          </aside>
        </div>
      </section>

      <section class="layout">
        <section class="panel">
          <h2>Build Response Pack</h2>
          <p class="sub">Paste internal security context, compliance notes, and what you know about current controls. QuestSlate will turn them into a structured response packet.</p>
          <form id="questForm">
            <label>
              Security context
              <textarea name="notes" placeholder="We host on AWS, encrypt data at rest, use SSO for employees, annual pentest planned, no SOC 2 yet, customer data stays in US region..." required></textarea>
            </label>
            <div class="row">
              <button id="submitBtn" type="submit">Generate Pack</button>
              <button id="demoBtn" type="button" class="ghost">Load demo context</button>
            </div>
            <div class="loading" id="loading">Drafting questionnaire answers and compliance follow-ups...</div>
            <div class="error" id="error"></div>
          </form>
        </section>

        <section class="panel">
          <h2>Live Output</h2>
          <p class="sub">Built for real security reviews and customer due diligence, not generic policy writing.</p>
          <div id="empty" class="results">
            <div class="result">
              <h3>No response pack yet</h3>
              <p class="mini">Run the generator to get answer drafts, disclosures, gaps, follow-up items, and a customer email draft.</p>
            </div>
          </div>
          <div id="results" class="results" hidden></div>
        </section>
      </section>
    </div>

    <script>
      const form = document.getElementById("questForm");
      const submitBtn = document.getElementById("submitBtn");
      const demoBtn = document.getElementById("demoBtn");
      const loading = document.getElementById("loading");
      const error = document.getElementById("error");
      const empty = document.getElementById("empty");
      const results = document.getElementById("results");

      demoBtn.addEventListener("click", () => {
        form.notes.value = "B2B SaaS product hosted on AWS in the US. Data encrypted at rest and in transit. Employees use SSO and MFA. Role-based access exists for internal systems. Backups run daily. Annual penetration test is planned but not completed yet. No SOC 2 certification today. Vendor review questions often ask about incident response, vulnerability management, and data residency. Sales team needs faster answers for enterprise prospects without overstating current controls.";
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        submitBtn.disabled = true;
        loading.style.display = "block";
        error.style.display = "none";

        try {
          const payload = Object.fromEntries(new FormData(form).entries());
          const response = await fetch("/api/respond", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || "Generation failed");
          render(data);
          empty.hidden = true;
          results.hidden = false;
        } catch (err) {
          error.textContent = err.message || "Unknown error";
          error.style.display = "block";
        } finally {
          submitBtn.disabled = false;
          loading.style.display = "none";
        }
      });

      function escapeHtml(value) {
        return String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function list(items) {
        return "<ol>" + items.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ol>";
      }

      function render(data) {
        results.innerHTML = [
          '<div class="result"><h3>Snapshot</h3>' +
          '<div class="pill">' + escapeHtml(data.snapshot.securityMaturity) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.buyerPressure) + '</div>' +
          '<div class="pill">' + escapeHtml(data.snapshot.responseReadiness) + '</div></div>',
          '<div class="result"><h3>Answer Drafts</h3>' +
            (data.answerDrafts || []).map((item) => '<p><strong>' + escapeHtml(item.questionTheme) + ' (' + escapeHtml(item.confidence) + '):</strong> ' + escapeHtml(item.answer) + '</p>').join('') +
          '</div>',
          '<div class="result"><h3>Required Disclosures</h3>' + list(data.disclosures || []) + '<p style="margin-top:12px"><strong>Gaps</strong></p>' + list(data.gaps || []) + '</div>',
          '<div class="result"><h3>Internal Follow-ups</h3>' + list(data.followUps || []) + '</div>',
          '<div class="result"><h3>Customer Email</h3><p><strong>Subject:</strong> ' + escapeHtml(data.customerEmail.subject) + '</p><p>' + escapeHtml(data.customerEmail.body) + '</p></div>',
          '<div class="result"><h3>Monetization</h3><p><strong>Offer:</strong> ' + escapeHtml(data.servicePitch.offer) + '</p><p><strong>Price idea:</strong> ' + escapeHtml(data.servicePitch.priceIdea) + '</p><p><strong>Upsell:</strong> ' + escapeHtml(data.servicePitch.upsell) + '</p></div>'
        ].join("");
      }
    </script>
  </body>
</html>`;

function json(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...(init.headers || {})
    }
  });
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  try {
    return JSON.parse(match[0]);
  } catch {
    return JSON.parse(jsonrepair(match[0]));
  }
}

function normalizePack(source) {
  const s = source || {};
  return {
    snapshot: {
      securityMaturity: s.snapshot?.securityMaturity || "Mid-stage controls with some formal gaps",
      buyerPressure: s.snapshot?.buyerPressure || "Enterprise buyer likely needs moderate-to-high assurance",
      responseReadiness: s.snapshot?.responseReadiness || "Many answers can be drafted now, but some need review"
    },
    answerDrafts: Array.isArray(s.answerDrafts) && s.answerDrafts.length ? s.answerDrafts : [
      {
        questionTheme: "Hosting and data residency",
        answer: "The product is hosted on a cloud provider and current data handling is scoped to the stated region in the provided context.",
        confidence: "medium"
      },
      {
        questionTheme: "Access controls",
        answer: "The company uses identity and access controls described in the supplied notes, including role-based access and stronger employee authentication where stated.",
        confidence: "medium"
      },
      {
        questionTheme: "Security testing and assurance",
        answer: "Current assurance activities should be described exactly as provided. If testing or certification is planned but not completed, that should be disclosed rather than overstated.",
        confidence: "high"
      }
    ],
    disclosures: Array.isArray(s.disclosures) && s.disclosures.length ? s.disclosures : [
      "Disclose any certifications or attestations that are not yet complete.",
      "State data residency and hosting boundaries exactly as currently implemented.",
      "Clarify when a control exists operationally but is not yet formalized in a named program."
    ],
    gaps: Array.isArray(s.gaps) && s.gaps.length ? s.gaps : [
      "Formal certification status may not meet stricter enterprise procurement standards.",
      "Planned testing or control improvements may still need evidence before being referenced as complete.",
      "Some questionnaire items may require legal, security, or infrastructure owner validation."
    ],
    followUps: Array.isArray(s.followUps) && s.followUps.length ? s.followUps : [
      "Confirm which answers need security-team approval before sending.",
      "Separate current controls from future roadmap commitments.",
      "Prepare supporting artifacts for the most likely follow-up questions."
    ],
    customerEmail: {
      subject: s.customerEmail?.subject || "Security questionnaire responses and follow-up items",
      body: s.customerEmail?.body || "Thanks for sending the questionnaire. We prepared a first response set based on our current security and compliance posture. A few items may require confirmation or supplemental documentation, and we will call those out clearly rather than overstate any controls."
    },
    servicePitch: {
      offer: s.servicePitch?.offer || "AI security questionnaire response packs for B2B SaaS and upmarket sales teams.",
      priceIdea: s.servicePitch?.priceIdea || "$59/seat/month for response packs, with higher tiers for trust-center sync and approval workflows.",
      upsell: s.servicePitch?.upsell || "Knowledge-base imports, trust-center sync, approval routing, and artifact management."
    }
  };
}

async function generatePack(notes, env) {
  const response = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    temperature: 0.35,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Security context:
${notes}`
      }
    ]
  });

  return normalizePack(extractJson(response.response || "{}"));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(APP_HTML, {
        headers: { "content-type": "text/html; charset=utf-8" }
      });
    }

    if (request.method === "POST" && url.pathname === "/api/respond") {
      try {
        const body = await request.json();
        const notes = String(body.notes || "").trim().slice(0, 7000);
        if (!notes) {
          return json({ error: "Security context is required" }, { status: 400 });
        }

        const pack = await generatePack(notes, env);
        return json(pack);
      } catch (error) {
        return json(
          { error: error instanceof Error ? error.message : "Unknown server error" },
          { status: 500 }
        );
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
