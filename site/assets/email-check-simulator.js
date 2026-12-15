// Site-only "Try it" row: pick a scenario and a DMARC policy, see the SPF,
// DKIM and DMARC results and where the email lands.
// Rule used: DMARC passes if SPF or DKIM passes (for the From domain).

export const SIMULATOR_SUMMARY = "Pick a scenario and a DMARC policy, and see how SPF, DKIM and DMARC decide where an email lands.";

const SCENARIOS = [
  {
    id: "normal",
    name: "Normal email",
    story: "Sam sends from Google Workspace, with SPF and DKIM set up.",
    spf: "pass",
    spfWhy: "Google's servers are on acme-outreach.com's guest list.",
    dkim: "pass",
    dkimWhy: "Google sealed the email and the public key in DNS matches.",
  },
  {
    id: "fake",
    name: "Fake sender",
    story: "A stranger puts sam@acme-outreach.com in the From line and sends from their own server.",
    spf: "fail",
    spfWhy: "The stranger's server isn't on the guest list.",
    dkim: "fail",
    dkimWhy: "There's no valid seal from acme-outreach.com.",
  },
  {
    id: "forgot",
    name: "Forgot to set up",
    story: "Sam starts sending before anyone added the SPF and DKIM records.",
    spf: "missing",
    spfWhy: "There's no SPF record, so there's no guest list to check.",
    dkim: "missing",
    dkimWhy: "Nothing signed the email, so there's no seal to check.",
  },
  {
    id: "forwarded",
    name: "Forwarded",
    story: "A prospect's old work address forwards Sam's email to their new inbox.",
    spf: "fail",
    spfWhy: "The forwarding server isn't on acme-outreach.com's guest list.",
    dkim: "pass",
    dkimWhy: "The seal travels with the email, so it still matches.",
  },
];

const POLICIES = ["none", "quarantine", "reject"];
const RESULT_LABEL = { pass: "Pass", fail: "Fail", missing: "Not set up" };

function outcomeFor(dmarcPass, policy) {
  if (dmarcPass) return { tone: "pass", label: "Inbox", why: "DMARC passed, so the email is delivered. From here, sender reputation decides inbox or spam." };
  if (policy === "none") return { tone: "fail", label: "Delivered but flagged", why: "p=none means deliver anyway. acme-outreach.com gets a report saying this email failed." };
  if (policy === "quarantine") return { tone: "fail", label: "Spam", why: "p=quarantine sends failing email to the spam folder." };
  return { tone: "fail", label: "Bounced", why: "p=reject tells the receiver to refuse it, so the sender gets a bounce." };
}

const h = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
};

function radioGroup(legend, name, options, checkedId, onChange, build) {
  const fieldset = h("fieldset", "sim-field");
  fieldset.append(h("legend", "kiln-kicker", legend));
  const wrap = h("div", options.wrapClass);
  for (const opt of options.items) {
    const label = h("label", options.itemClass);
    const input = h("input");
    Object.assign(input, { type: "radio", name, value: opt.id, checked: opt.id === checkedId });
    input.addEventListener("change", () => onChange(opt.id));
    label.append(input, ...build(opt));
    wrap.append(label);
  }
  fieldset.append(wrap);
  return fieldset;
}

export function createEmailCheckSimulator() {
  let scenarioId = SCENARIOS[0].id;
  let policy = "none";

  const root = h("div", "sim");
  const results = h("div", "sim-results");
  results.setAttribute("aria-live", "polite");

  const scenarios = radioGroup(
    "Scenario",
    "sim-scenario",
    { wrapClass: "sim-scenarios", itemClass: "sim-option", items: SCENARIOS },
    scenarioId,
    (id) => { scenarioId = id; update(); },
    (s) => [h("span", "sim-option-name", s.name), h("span", "sim-option-story", s.story)],
  );
  const policies = radioGroup(
    "acme-outreach.com's DMARC policy",
    "sim-policy",
    { wrapClass: "sim-policies", itemClass: "sim-pill", items: POLICIES.map((id) => ({ id })) },
    policy,
    (id) => { policy = id; update(); },
    (p) => [h("code", null, `p=${p.id}`)],
  );

  root.append(scenarios, policies, results);

  function check(label, result, why) {
    const box = h("div", "sim-check");
    const head = h("div", "sim-check-head");
    head.append(h("span", "kiln-kicker", label), h("span", `status status-${result === "pass" ? "pass" : "fail"}`, RESULT_LABEL[result]));
    box.append(head, h("p", null, why));
    return box;
  }

  function update() {
    const s = SCENARIOS.find((x) => x.id === scenarioId);
    const dmarcPass = s.spf === "pass" || s.dkim === "pass";
    const dmarcWhy = dmarcPass
      ? `${s.dkim === "pass" ? "DKIM" : "SPF"} passed for acme-outreach.com, the domain in the From line.`
      : `Neither SPF nor DKIM passed, so the DMARC policy (p=${policy}) decides.`;
    const outcome = outcomeFor(dmarcPass, policy);

    const out = h("div", `sim-outcome tone-${outcome.tone}`);
    out.append(h("span", "kiln-kicker", "Where it lands"), h("strong", "sim-outcome-label", outcome.label), h("p", null, outcome.why));

    results.replaceChildren(check("SPF", s.spf, s.spfWhy), check("DKIM", s.dkim, s.dkimWhy), check("DMARC", dmarcPass ? "pass" : "fail", dmarcWhy), out);
    for (const label of root.querySelectorAll("label")) label.classList.toggle("is-checked", label.querySelector("input").checked);
  }

  update();
  return root;
}
