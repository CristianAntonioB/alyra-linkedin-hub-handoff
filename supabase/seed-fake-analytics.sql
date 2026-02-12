-- Fake Analytics Dataset for Testing
-- 20 posts across 4 performance tiers with full analytics, history, and status workflow
-- Run this in Supabase SQL Editor after all migrations are applied

DO $$
DECLARE
  v_owner UUID;
  -- HIGH performers
  v_h1 UUID := gen_random_uuid();
  v_h2 UUID := gen_random_uuid();
  v_h3 UUID := gen_random_uuid();
  v_h4 UUID := gen_random_uuid();
  v_h5 UUID := gen_random_uuid();
  -- GOOD performers
  v_g1 UUID := gen_random_uuid();
  v_g2 UUID := gen_random_uuid();
  v_g3 UUID := gen_random_uuid();
  v_g4 UUID := gen_random_uuid();
  v_g5 UUID := gen_random_uuid();
  -- AVERAGE performers
  v_a1 UUID := gen_random_uuid();
  v_a2 UUID := gen_random_uuid();
  v_a3 UUID := gen_random_uuid();
  v_a4 UUID := gen_random_uuid();
  v_a5 UUID := gen_random_uuid();
  -- LOW performers
  v_l1 UUID := gen_random_uuid();
  v_l2 UUID := gen_random_uuid();
  v_l3 UUID := gen_random_uuid();
  v_l4 UUID := gen_random_uuid();
  v_l5 UUID := gen_random_uuid();
BEGIN
  -- Pick the oldest profile (typically the admin/primary user)
  SELECT id INTO v_owner FROM profiles ORDER BY created_at ASC LIMIT 1;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'No profiles found. Create a user account first.';
  END IF;

  -- ============================================
  -- CLEANUP: Remove previously seeded fake data
  -- ============================================
  DELETE FROM analytics_history WHERE post_id IN (
    SELECT id FROM posts WHERE experiment_tag LIKE 'FAKE:%'
  );
  DELETE FROM post_analytics WHERE post_id IN (
    SELECT id FROM posts WHERE experiment_tag LIKE 'FAKE:%'
  );
  DELETE FROM status_history WHERE post_id IN (
    SELECT id FROM posts WHERE experiment_tag LIKE 'FAKE:%'
  );
  DELETE FROM posts WHERE experiment_tag LIKE 'FAKE:%';

  -- ============================================
  -- POSTS (20 rows)
  -- ============================================

  -- H1: Vulnerability story — 6.37% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_h1, '2025-12-15', '09:00:00', 'I Almost Shut Down Alyra After Our First Enterprise Demo',
   'I stood in front of a room of 12 insurance executives. Our AI gave the wrong answer on the first question. Here is what happened next.',
   'I stood in front of a room of 12 insurance executives. Our AI gave the wrong answer on the first question. Here is what happened next.

The room went silent. Twelve faces staring. Our CTO turned pale.

I had two choices: make excuses or own it completely.

I said: "That is exactly why you need us. Because right now, your AI is doing this without anyone catching it."

The silence broke. The VP of Claims leaned forward and said, "Tell me more."

That moment taught me the most important lesson in enterprise sales: vulnerability is not weakness. It is the fastest path to trust.

We closed that deal 3 weeks later. Not despite the failure — because of it.

If your AI product is perfect in every demo, you are probably hiding something. And your prospects know it.

What is the biggest demo failure that turned into your best customer?',
   1, 1, 1, 'Question', 'Posted', v_owner, 'urn:li:share:fake-h1a1', '2025-12-15T09:00:00-05:00',
   'I stood in front of a room of 12 insurance executives. Our AI gave the wrong answer on the first question. Here is what happened next.',
   'FAKE:Vulnerability', '2025-12-10T09:00:00-05:00', '2025-12-15T09:00:00-05:00');

  -- H2: Contrarian take — 6.59% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_h2, '2025-12-22', '08:30:00', 'Stop Calling It AI Automation — It Is Decision Augmentation',
   'Every vendor in claims tech is selling you automation. That is the wrong word, and it is costing you trust with regulators.',
   'Every vendor in claims tech is selling you automation. That is the wrong word, and it is costing you trust with regulators.

Here is why the distinction matters:

Automation implies replacing human judgment.
Augmentation implies enhancing human judgment.

Regulators do not care about your processing speed. They care about accountability. When you say "automated," they hear "no human in the loop."

When you say "augmented," they hear "faster, better-informed human decisions."

Same technology. Different framing. Wildly different regulatory outcomes.

I have watched 3 companies get flagged by state insurance departments this year. All of them used the word "automated" in their compliance filings.

The companies that sailed through? They positioned as "decision support."

Words matter. Especially in regulated industries.

Stop selling automation. Start selling augmentation.

What language do you use when describing AI to regulators?',
   2, 2, 2, 'Comment', 'Posted', v_owner, 'urn:li:share:fake-h2b2', '2025-12-22T08:30:00-05:00',
   'Every vendor in claims tech is selling you automation. That is the wrong word, and it is costing you trust with regulators.',
   'FAKE:Contrarian', '2025-12-17T09:00:00-05:00', '2025-12-22T08:30:00-05:00');

  -- H3: Data-backed insight — 7.72% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_h3, '2025-12-29', '10:00:00', 'We Analyzed 500 AI-Denied Claims. Here Is What the Data Reveals.',
   'After reviewing 500 claims flagged by AI systems, one pattern emerged that nobody talks about.',
   'After reviewing 500 claims flagged by AI systems, one pattern emerged that nobody talks about.

72% of AI-denied claims were denied for the right reasons.
But 28% were denied because of data quality issues — not fraud, not policy violations.

Bad data in. Bad decisions out.

The breakdown of that 28%:
- 12% had incomplete medical records
- 9% had mismatched dates between incident and filing
- 7% had OCR errors in scanned documents

None of these are the claimant''s fault. And none of them should result in a denial.

The fix is not better AI. The fix is better data pipelines upstream of your AI.

We built a pre-processing layer that catches these issues before they reach the model. Result: 40% fewer false denials. 60% fewer appeals.

If you are investing in AI for claims, invest twice as much in data quality.

DM me if you want our data quality checklist — happy to share it.',
   1, 2, 10, 'DM', 'Posted', v_owner, 'urn:li:share:fake-h3c3', '2025-12-29T10:00:00-05:00',
   'After reviewing 500 claims flagged by AI systems, one pattern emerged that nobody talks about.',
   'FAKE:DataInsight', '2025-12-24T09:00:00-05:00', '2025-12-29T10:00:00-05:00');

  -- H4: Founder lesson — 6.00% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_h4, '2026-01-08', '09:15:00', 'What 2 Years of Building Legal AI Taught Me About Trust',
   'When a law firm partner told me our AI was less trustworthy than a first-year associate, I realized we had been building the wrong thing.',
   'When a law firm partner told me our AI was less trustworthy than a first-year associate, I realized we had been building the wrong thing.

We had been optimizing for accuracy. 97.3% on contract clause extraction. We were proud.

But this partner did not care about accuracy. He cared about predictability.

A first-year associate makes mistakes. But the partner knows what kind of mistakes they will make. They are predictable.

Our AI was 97.3% accurate but unpredictably wrong. When it missed, it missed in ways that made no human sense.

That conversation changed everything about how we build.

Now we optimize for:
1. Predictable failure modes (fail like a human would)
2. Confidence calibration (know what you do not know)
3. Transparent reasoning (show your work)

Accuracy went from 97.3% to 94.1%. But trust went from zero to "we cannot work without it."

Sometimes building a better product means accepting worse numbers.

What metrics are you optimizing that might be hurting trust?',
   3, 1, 1, 'Question', 'Posted', v_owner, 'urn:li:share:fake-h4d4', '2026-01-08T09:15:00-05:00',
   'When a law firm partner told me our AI was less trustworthy than a first-year associate, I realized we had been building the wrong thing.',
   'FAKE:FounderLesson', '2026-01-03T09:00:00-05:00', '2026-01-08T09:15:00-05:00');

  -- H5: Pattern interrupt — 6.74% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_h5, '2026-01-20', '08:00:00', 'The Resume I Sent to 100 Insurance Companies Before Starting Alyra',
   'Before I became a founder, I applied to 100 insurance companies. Every single one rejected me. That rejection built this company.',
   'Before I became a founder, I applied to 100 insurance companies. Every single one rejected me. That rejection built this company.

In 2022, I was a data scientist who wanted to fix insurance from the inside. I sent 100 applications. Got 3 interviews. Zero offers.

The feedback was always the same: "You do not have insurance experience."

I did not understand insurance workflows.
I did not speak the language of underwriting.
I did not know what adjusters actually do all day.

So I spent 6 months learning. I rode along with adjusters. I sat in on claims reviews. I read every NAIC bulletin from the past 5 years.

Then I realized: the industry did not need another insider. It needed someone who could see the broken processes that insiders had normalized.

Every "no" taught me something the industry could not see about itself.

Today, Alyra serves the companies that once rejected me. Not with resentment — with gratitude. They showed me exactly what needed to change.

If you are getting rejected from an industry, maybe you are the one who should be disrupting it.

What rejection ended up being the best thing that happened to your career?',
   3, 1, 4, 'Question', 'Posted', v_owner, 'urn:li:share:fake-h5e5', '2026-01-20T08:00:00-05:00',
   'Before I became a founder, I applied to 100 insurance companies. Every single one rejected me. That rejection built this company.',
   'FAKE:PatternInterrupt', '2026-01-15T09:00:00-05:00', '2026-01-20T08:00:00-05:00');

  -- G1: How-to listicle — 3.72% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_g1, '2025-12-18', '09:00:00', '5 Steps to Audit-Proof Your Claims AI Before Regulators Come Knocking',
   'The DOI is increasing AI audits by 300% this year. Here are 5 steps to prepare.',
   'The DOI is increasing AI audits by 300% this year. Here are 5 steps to prepare.

1. Document every model decision with a timestamp and reasoning chain
2. Build a bias testing suite that runs monthly on protected classes
3. Create a human override log — every time an adjuster overrules the AI, record why
4. Maintain model versioning with rollback capability
5. Establish a clear escalation path from AI recommendation to human review

Most claims teams have 1 or 2 of these. Regulators expect all 5.

The teams that prepare now will sail through audits. The ones that wait will scramble.

We built a free audit readiness checklist based on NAIC guidelines. Link in comments.',
   2, 2, 2, 'Link', 'Posted', v_owner, 'urn:li:share:fake-g1f1', '2025-12-18T09:00:00-05:00',
   'The DOI is increasing AI audits by 300% this year. Here are 5 steps to prepare.',
   'FAKE:Listicle', '2025-12-13T09:00:00-05:00', '2025-12-18T09:00:00-05:00');

  -- G2: Industry framework — 3.71% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_g2, '2025-12-27', '09:30:00', 'The 3 Layers of AI Governance Every Insurance CTO Should Know',
   'Most insurance CTOs think AI governance means having a policy document. It actually requires 3 operational layers.',
   'Most insurance CTOs think AI governance means having a policy document. It actually requires 3 operational layers.

Layer 1: Technical Governance
Model monitoring, drift detection, performance benchmarks. This is where most teams stop.

Layer 2: Process Governance
Who approves model changes? How are edge cases escalated? What is the rollback procedure? This is where most teams fail.

Layer 3: Stakeholder Governance
How do you communicate AI decisions to claimants? To regulators? To your board? This is where most teams do not even start.

The CTOs who build all 3 layers sleep well at night. The ones who only build Layer 1 are one regulatory inquiry away from a crisis.

DM me for our AI Governance Framework template — built from conversations with 20+ insurance CTOs.',
   1, 2, 2, 'DM', 'Posted', v_owner, 'urn:li:share:fake-g2g2', '2025-12-27T09:30:00-05:00',
   'Most insurance CTOs think AI governance means having a policy document. It actually requires 3 operational layers.',
   'FAKE:Framework', '2025-12-22T09:00:00-05:00', '2025-12-27T09:30:00-05:00');

  -- G3: Case study — 4.65% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_g3, '2026-01-05', '09:00:00', 'How One Claims Team Reduced Review Time by 40% Without Replacing Adjusters',
   'A 50-person claims team told us they would never trust AI. 6 months later, they cannot imagine working without it.',
   'A 50-person claims team told us they would never trust AI. 6 months later, they cannot imagine working without it.

Here is what we did differently:

Week 1-2: We shadowed adjusters. Did not pitch. Just watched and asked questions.

Week 3-4: We identified the 3 most time-consuming manual tasks. Not the most complex — the most repetitive.

Month 2-3: We built AI assistance for those 3 tasks only. The AI suggests, the human decides.

Month 4-6: Adjusters started trusting the suggestions. Override rate dropped from 60% to 15%.

Result: 40% faster review times. Zero job losses. Higher adjuster satisfaction scores.

The secret? We did not try to replace their judgment. We eliminated the busywork so they could focus on judgment.

AI adoption is not a technology problem. It is a trust problem. And trust is built one small win at a time.

DM me if you want to see how we structured the rollout plan.',
   2, 2, 4, 'DM', 'Posted', v_owner, 'urn:li:share:fake-g3h3', '2026-01-05T09:00:00-05:00',
   'A 50-person claims team told us they would never trust AI. 6 months later, they cannot imagine working without it.',
   'FAKE:CaseStudy', '2025-12-31T09:00:00-05:00', '2026-01-05T09:00:00-05:00');

  -- G4: Partnership invite — 4.50% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_g4, '2026-01-15', '08:45:00', 'Looking for 3 Legal Ops Leaders to Co-Build Our Contract Review Module',
   'We are not selling you software. We are inviting you to build it with us. Here is why that matters.',
   'We are not selling you software. We are inviting you to build it with us. Here is why that matters.

Most legal AI tools are built by engineers who have never reviewed a contract under deadline pressure.

We want to change that.

We are looking for 3 Legal Ops leaders who want to:
- Shape the product roadmap based on real workflows
- Get early access to features 6 months before release
- Influence how AI handles edge cases in contract review

What you get: Free access during development. Direct line to our engineering team. Your name on the product.

What we get: The truth about what legal teams actually need.

No commitments. No contracts. Just a conversation about building something that actually works.

If this sounds interesting, DM me with your biggest contract review pain point. That is the starting point.',
   4, 4, 8, 'DM', 'Posted', v_owner, 'urn:li:share:fake-g4i4', '2026-01-15T08:45:00-05:00',
   'We are not selling you software. We are inviting you to build it with us. Here is why that matters.',
   'FAKE:PartnerInvite', '2026-01-10T09:00:00-05:00', '2026-01-15T08:45:00-05:00');

  -- G5: Milestone story — 3.25% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_g5, '2026-01-28', '09:00:00', 'Alyra Just Processed Our 10,000th AI-Assisted Claim. Here Is What We Learned.',
   '10,000 claims processed with AI augmentation. The lessons surprised even us.',
   '10,000 claims processed with AI augmentation. The lessons surprised even us.

Lesson 1: Speed is not the biggest value. Consistency is. Adjusters told us the AI did not make them faster — it made them more consistent across similar claims.

Lesson 2: The AI learns from overrides. Every time an adjuster overrules the AI, we learn something about edge cases that no training data captures.

Lesson 3: Trust compounds. The first 1,000 claims took 4 months. The next 9,000 took 5 months. Once trust is established, adoption accelerates.

Lesson 4: Data quality matters more than model quality. We spent 60% of our engineering time on data pipelines, not models. Best investment we made.

10,000 is a milestone. But it is also just the beginning. The real test is 100,000 — when edge cases become the norm.

Thank you to every claims team that trusted us with their workflows. We do not take that trust lightly.

What milestone taught you the most about your product?',
   3, 1, 4, 'Comment', 'Posted', v_owner, 'urn:li:share:fake-g5j5', '2026-01-28T09:00:00-05:00',
   '10,000 claims processed with AI augmentation. The lessons surprised even us.',
   'FAKE:Milestone', '2026-01-23T09:00:00-05:00', '2026-01-28T09:00:00-05:00');

  -- A1: Standard educational — 2.62% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_a1, '2025-12-20', '12:00:00', 'Understanding Uncertainty Quantification in Claims AI',
   'Your AI model says 92% confidence. But what does that actually mean for the adjuster reviewing the claim?',
   'Your AI model says 92% confidence. But what does that actually mean for the adjuster reviewing the claim?

Most AI systems output a confidence score. Most humans have no idea how to interpret it.

92% confidence does not mean "92% chance this is correct." It means the model''s internal probability distribution peaks at 92% for this class.

For adjusters, what matters is: should I trust this or review it manually?

We built a simple traffic light system:
Green (>95%): AI recommendation is reliable. Proceed.
Yellow (80-95%): Review recommended. AI provides supporting evidence.
Red (<80%): Manual review required. AI flags potential issues.

This reduced cognitive load by translating math into actionable guidance.

How does your team communicate AI confidence to end users?',
   2, 2, 2, 'Question', 'Posted', v_owner, 'urn:li:share:fake-a1k1', '2025-12-20T12:00:00-05:00',
   'Your AI model says 92% confidence. But what does that actually mean for the adjuster reviewing the claim?',
   'FAKE:Technical', '2025-12-15T09:00:00-05:00', '2025-12-20T12:00:00-05:00');

  -- A2: Year-end reflection — 2.89% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_a2, '2026-01-02', '09:00:00', '3 Trends That Will Shape Legal AI in 2026',
   '2025 was the year legal AI went mainstream. 2026 will be the year it gets regulated. Here is what to watch.',
   '2025 was the year legal AI went mainstream. 2026 will be the year it gets regulated. Here is what to watch.

Trend 1: Mandatory AI Disclosure
Courts will start requiring disclosure when AI was used in legal document preparation. California and New York are already drafting rules.

Trend 2: Specialization Over Generalization
The era of "GPT for everything" in legal is ending. Firms want purpose-built tools for specific practice areas.

Trend 3: Human-AI Collaboration Standards
Bar associations will publish guidelines for how lawyers should supervise AI outputs. This creates opportunity for tools that build in supervision workflows.

The firms that prepare for regulation now will have a competitive advantage when it arrives.

What trend are you watching most closely?',
   1, 2, 10, 'Question', 'Posted', v_owner, 'urn:li:share:fake-a2l2', '2026-01-02T09:00:00-05:00',
   '2025 was the year legal AI went mainstream. 2026 will be the year it gets regulated. Here is what to watch.',
   'FAKE:Predictions', '2025-12-28T09:00:00-05:00', '2026-01-02T09:00:00-05:00');

  -- A3: Personal update — 2.36% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_a3, '2026-01-10', '14:00:00', 'Why I Stopped Checking LinkedIn Metrics Every Day',
   'I used to check our post analytics 5 times a day. Then I realized the metrics that matter are not on LinkedIn.',
   'I used to check our post analytics 5 times a day. Then I realized the metrics that matter are not on LinkedIn.

Impressions feel good. Comments feel great. But neither pays the bills.

The metrics that actually moved our business:
- DMs from ideal customers (not vanity connections)
- Demo requests that mention a specific post
- Inbound partnership inquiries

I stopped optimizing for reach and started optimizing for resonance.

Fewer impressions. More conversations that matter.

The irony? When I stopped chasing metrics, the metrics improved. Because I was writing for the right audience instead of the largest audience.

What metric did you stop tracking that improved your results?',
   3, 1, 1, 'Question', 'Posted', v_owner, 'urn:li:share:fake-a3m3', '2026-01-10T14:00:00-05:00',
   'I used to check our post analytics 5 times a day. Then I realized the metrics that matter are not on LinkedIn.',
   'FAKE:Personal', '2026-01-05T09:00:00-05:00', '2026-01-10T14:00:00-05:00');

  -- A4: Lead magnet — 2.00% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_a4, '2026-01-22', '09:30:00', 'The Audit Trail Checklist Every Claims AI Team Needs',
   'Before your next AI deployment, run through this 7-point audit trail checklist.',
   'Before your next AI deployment, run through this 7-point audit trail checklist.

1. Decision logging — every AI recommendation with timestamp
2. Data lineage — which data sources informed each decision
3. Model version tracking — which model version made which decisions
4. Override documentation — when and why humans overruled the AI
5. Bias monitoring — regular fairness checks across protected classes
6. Performance baselines — accuracy metrics tracked over time
7. Regulatory mapping — which regulations apply to each decision type

Most teams have 2-3 of these. Regulators increasingly expect all 7.

DM me "checklist" and I will send you the full template with implementation guidance.',
   2, 3, 3, 'DM', 'Posted', v_owner, 'urn:li:share:fake-a4n4', '2026-01-22T09:30:00-05:00',
   'Before your next AI deployment, run through this 7-point audit trail checklist.',
   'FAKE:LeadMagnet', '2026-01-17T09:00:00-05:00', '2026-01-22T09:30:00-05:00');

  -- A5: Partnership update — 2.29% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_a5, '2026-02-03', '09:00:00', 'What We Are Building With Our 3 Legal Tech Partners This Quarter',
   'Q1 2026 roadmap: 3 partners, 2 integrations, 1 shared mission. Here is what we are working on.',
   'Q1 2026 roadmap: 3 partners, 2 integrations, 1 shared mission. Here is what we are working on.

Partner 1: A mid-size law firm helping us refine contract clause extraction for employment law.

Partner 2: An insurance carrier co-developing our claims triage workflow with their 200-person adjustor team.

Partner 3: A legal ops consultancy testing our audit trail module with 5 of their clients.

Two platform integrations in progress:
- NetDocuments for document management sync
- Relativity for eDiscovery workflow integration

We chose to build in public because transparency builds trust. And in regulated industries, trust is everything.

Interested in our partner program? Link to details in comments.',
   4, 4, 7, 'Link', 'Posted', v_owner, 'urn:li:share:fake-a5o5', '2026-02-03T09:00:00-05:00',
   'Q1 2026 roadmap: 3 partners, 2 integrations, 1 shared mission. Here is what we are working on.',
   'FAKE:PartnerUpdate', '2026-01-29T09:00:00-05:00', '2026-02-03T09:00:00-05:00');

  -- L1: Generic hiring post — 0.94% ER (posted at 5 PM)
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_l1, '2025-12-16', '17:00:00', 'Alyra Is Hiring a Senior ML Engineer',
   'We are growing the team. If you are passionate about AI in insurance, check out this role.',
   'We are growing the team. If you are passionate about AI in insurance, check out this role.

We are looking for a Senior ML Engineer to join Alyra. You will work on claims processing AI and legal document analysis.

Requirements:
- 5+ years ML experience
- Experience with NLP and document processing
- Python, PyTorch or TensorFlow

Nice to have:
- Insurance or legal domain experience
- Experience with regulatory compliance

Apply through the link in comments.',
   2, 2, 9, 'Link', 'Posted', v_owner, 'urn:li:share:fake-l1p1', '2025-12-16T17:00:00-05:00',
   'We are growing the team. If you are passionate about AI in insurance, check out this role.',
   'FAKE:Hiring', '2025-12-11T09:00:00-05:00', '2025-12-16T17:00:00-05:00');

  -- L2: Holiday post nobody saw — 0.71% ER (Christmas Day)
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_l2, '2025-12-25', '11:00:00', 'Reflecting on Our First Year Building AI for Legal Teams',
   'As the year wraps up, here is a look back at what building legal AI taught us.',
   'As the year wraps up, here is a look back at what building legal AI taught us.

This year we learned that building AI for legal teams is fundamentally different from building AI for other industries. The stakes are higher, the tolerance for error is lower, and the humans in the loop are more skeptical.

We are grateful for every partner, customer, and advisor who made this year possible.

Looking forward to what 2026 brings.',
   3, 1, 1, 'None', 'Posted', v_owner, 'urn:li:share:fake-l2q2', '2025-12-25T11:00:00-05:00',
   'As the year wraps up, here is a look back at what building legal AI taught us.',
   'FAKE:Holiday', '2025-12-20T09:00:00-05:00', '2025-12-25T11:00:00-05:00');

  -- L3: Dense technical post — 0.95% ER (late afternoon)
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_l3, '2026-01-12', '16:30:00', 'Implementing SHAP Values for Claims Decision Explainability',
   'Here is how we implemented SHAP (SHapley Additive exPlanations) to explain our claims AI decisions to regulators.',
   'Here is how we implemented SHAP (SHapley Additive exPlanations) to explain our claims AI decisions to regulators.

SHAP provides a mathematically grounded approach to feature attribution. For each claim decision, we can show which input features contributed most to the output.

Implementation approach:
- TreeSHAP for our gradient boosted models
- KernelSHAP for our neural network components
- Integrated into our decision logging pipeline

The technical challenge was performance. KernelSHAP is computationally expensive at inference time. We solved this with background dataset sampling and caching.

Still working on making the SHAP visualizations interpretable for non-technical regulators.',
   1, 2, 2, 'None', 'Posted', v_owner, 'urn:li:share:fake-l3r3', '2026-01-12T16:30:00-05:00',
   'Here is how we implemented SHAP (SHapley Additive exPlanations) to explain our claims AI decisions to regulators.',
   'FAKE:DeepTech', '2026-01-07T09:00:00-05:00', '2026-01-12T16:30:00-05:00');

  -- L4: Low-effort announcement — 0.86% ER (8 PM)
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_l4, '2026-01-25', '20:00:00', 'Excited to Announce Our New Integration Partner',
   'Thrilled to share that we are partnering with a leading claims management platform.',
   'Thrilled to share that we are partnering with a leading claims management platform.

This integration will allow claims teams to access Alyra''s AI augmentation directly within their existing workflow.

More details coming soon. Stay tuned!',
   4, 4, 6, 'Link', 'Posted', v_owner, 'urn:li:share:fake-l4s4', '2026-01-25T20:00:00-05:00',
   'Thrilled to share that we are partnering with a leading claims management platform.',
   'FAKE:Announcement', '2026-01-20T09:00:00-05:00', '2026-01-25T20:00:00-05:00');

  -- L5: Link-heavy blog promo — 0.80% ER
  INSERT INTO posts (id, post_date, scheduled_time, topic, hook, content_body, content_pillar_id, post_type_id, growth_loop_stage, cta_type, status, owner_id, linkedin_post_urn, posted_at, linkedin_post_content, experiment_tag, created_at, updated_at) VALUES
  (v_l5, '2026-02-08', '18:00:00', 'New Blog Post: How AI Is Changing Insurance Claims Workflows',
   'Check out our latest blog post on AI in claims processing.',
   'Check out our latest blog post on AI in claims processing.

We just published a deep dive into how AI is transforming claims workflows in 2026.

Read it here: [link]

Key takeaways:
- AI augmentation vs automation
- The regulatory landscape
- Implementation best practices

Let us know what you think!',
   2, 3, 3, 'Link', 'Posted', v_owner, 'urn:li:share:fake-l5t5', '2026-02-08T18:00:00-05:00',
   'Check out our latest blog post on AI in claims processing.',
   'FAKE:BlogPromo', '2026-02-03T09:00:00-05:00', '2026-02-08T18:00:00-05:00');

  -- ============================================
  -- POST ANALYTICS (20 rows)
  -- ============================================

  INSERT INTO post_analytics (post_id, linkedin_post_urn, impressions, reach, reactions_total, comments_count, reposts_count, clicks_total, reactions_breakdown, engagement_rate, synced_at, sync_source) VALUES
  -- HIGH performers
  (v_h1, 'urn:li:share:fake-h1a1', 8200, 6100, 245, 87, 34, 156, '{"like":98,"celebrate":42,"support":28,"love":35,"insightful":38,"funny":4}', 0.0637, NOW(), 'manual'),
  (v_h2, 'urn:li:share:fake-h2b2', 5400, 3900, 168, 54, 22, 112, '{"like":72,"celebrate":25,"support":18,"love":12,"insightful":38,"funny":3}', 0.0659, NOW(), 'manual'),
  (v_h3, 'urn:li:share:fake-h3c3', 6800, 5200, 210, 72, 45, 198, '{"like":85,"celebrate":30,"support":22,"love":18,"insightful":50,"funny":5}', 0.0772, NOW(), 'manual'),
  (v_h4, 'urn:li:share:fake-h4d4', 7500, 5800, 225, 63, 28, 134, '{"like":92,"celebrate":38,"support":32,"love":28,"insightful":30,"funny":5}', 0.0600, NOW(), 'manual'),
  (v_h5, 'urn:li:share:fake-h5e5', 4200, 3100, 135, 48, 18, 82, '{"like":55,"celebrate":22,"support":20,"love":18,"insightful":16,"funny":4}', 0.0674, NOW(), 'manual'),
  -- GOOD performers
  (v_g1, 'urn:li:share:fake-g1f1', 1800, 1300, 28, 12, 5, 22, '{"like":14,"celebrate":4,"support":2,"love":1,"insightful":6,"funny":1}', 0.0372, NOW(), 'manual'),
  (v_g2, 'urn:li:share:fake-g2g2', 1400, 1050, 22, 8, 4, 18, '{"like":10,"celebrate":3,"support":2,"love":1,"insightful":5,"funny":1}', 0.0371, NOW(), 'manual'),
  (v_g3, 'urn:li:share:fake-g3h3', 2000, 1500, 35, 14, 6, 38, '{"like":16,"celebrate":5,"support":4,"love":3,"insightful":6,"funny":1}', 0.0465, NOW(), 'manual'),
  (v_g4, 'urn:li:share:fake-g4i4', 1200, 900, 18, 9, 3, 24, '{"like":8,"celebrate":3,"support":2,"love":1,"insightful":3,"funny":1}', 0.0450, NOW(), 'manual'),
  (v_g5, 'urn:li:share:fake-g5j5', 1600, 1200, 24, 10, 4, 14, '{"like":11,"celebrate":5,"support":2,"love":2,"insightful":3,"funny":1}', 0.0325, NOW(), 'manual'),
  -- AVERAGE performers
  (v_a1, 'urn:li:share:fake-a1k1', 650, 480, 8, 3, 1, 5, '{"like":4,"celebrate":1,"support":1,"love":0,"insightful":2,"funny":0}', 0.0262, NOW(), 'manual'),
  (v_a2, 'urn:li:share:fake-a2l2', 900, 680, 12, 4, 2, 8, '{"like":6,"celebrate":2,"support":1,"love":0,"insightful":3,"funny":0}', 0.0289, NOW(), 'manual'),
  (v_a3, 'urn:li:share:fake-a3m3', 550, 400, 7, 3, 0, 3, '{"like":4,"celebrate":1,"support":1,"love":1,"insightful":0,"funny":0}', 0.0236, NOW(), 'manual'),
  (v_a4, 'urn:li:share:fake-a4n4', 750, 560, 6, 2, 1, 6, '{"like":3,"celebrate":1,"support":0,"love":0,"insightful":2,"funny":0}', 0.0200, NOW(), 'manual'),
  (v_a5, 'urn:li:share:fake-a5o5', 480, 350, 5, 1, 1, 4, '{"like":3,"celebrate":1,"support":0,"love":0,"insightful":1,"funny":0}', 0.0229, NOW(), 'manual'),
  -- LOW performers
  (v_l1, 'urn:li:share:fake-l1p1', 320, 220, 2, 0, 0, 1, '{"like":2,"celebrate":0,"support":0,"love":0,"insightful":0,"funny":0}', 0.0094, NOW(), 'manual'),
  (v_l2, 'urn:li:share:fake-l2q2', 280, 190, 2, 0, 0, 0, '{"like":1,"celebrate":1,"support":0,"love":0,"insightful":0,"funny":0}', 0.0071, NOW(), 'manual'),
  (v_l3, 'urn:li:share:fake-l3r3', 420, 300, 3, 1, 0, 0, '{"like":1,"celebrate":0,"support":0,"love":0,"insightful":2,"funny":0}', 0.0095, NOW(), 'manual'),
  (v_l4, 'urn:li:share:fake-l4s4', 350, 240, 3, 0, 0, 0, '{"like":2,"celebrate":1,"support":0,"love":0,"insightful":0,"funny":0}', 0.0086, NOW(), 'manual'),
  (v_l5, 'urn:li:share:fake-l5t5', 250, 170, 1, 0, 0, 1, '{"like":1,"celebrate":0,"support":0,"love":0,"insightful":0,"funny":0}', 0.0080, NOW(), 'manual');

  -- ============================================
  -- ANALYTICS HISTORY (daily snapshots)
  -- HIGH = 5 days: 20%→50%→80%→95%→100%
  -- GOOD = 4 days: 30%→65%→90%→100%
  -- AVG  = 3 days: 40%→80%→100%
  -- LOW  = 3 days: 50%→85%→100%
  -- ============================================

  -- H1 (posted 2025-12-15): 8200 imp, 245 react, 87 comm, 34 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_h1, '2025-12-15', 1640, 1220, 49, 17, 7, 0.0445),
  (v_h1, '2025-12-16', 4100, 3050, 123, 44, 17, 0.0449),
  (v_h1, '2025-12-17', 6560, 4880, 196, 70, 27, 0.0447),
  (v_h1, '2025-12-18', 7790, 5795, 233, 83, 32, 0.0447),
  (v_h1, '2025-12-19', 8200, 6100, 245, 87, 34, 0.0446);

  -- H2 (posted 2025-12-22): 5400 imp, 168 react, 54 comm, 22 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_h2, '2025-12-22', 1080, 780, 34, 11, 4, 0.0454),
  (v_h2, '2025-12-23', 2700, 1950, 84, 27, 11, 0.0452),
  (v_h2, '2025-12-24', 4320, 3120, 134, 43, 18, 0.0451),
  (v_h2, '2025-12-25', 5130, 3705, 160, 51, 21, 0.0452),
  (v_h2, '2025-12-26', 5400, 3900, 168, 54, 22, 0.0452);

  -- H3 (posted 2025-12-29): 6800 imp, 210 react, 72 comm, 45 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_h3, '2025-12-29', 1360, 1040, 42, 14, 9, 0.0478),
  (v_h3, '2025-12-30', 3400, 2600, 105, 36, 23, 0.0482),
  (v_h3, '2025-12-31', 5440, 4160, 168, 58, 36, 0.0482),
  (v_h3, '2026-01-01', 6460, 4940, 200, 68, 43, 0.0481),
  (v_h3, '2026-01-02', 6800, 5200, 210, 72, 45, 0.0481);

  -- H4 (posted 2026-01-08): 7500 imp, 225 react, 63 comm, 28 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_h4, '2026-01-08', 1500, 1160, 45, 13, 6, 0.0427),
  (v_h4, '2026-01-09', 3750, 2900, 113, 32, 14, 0.0424),
  (v_h4, '2026-01-10', 6000, 4640, 180, 50, 22, 0.0420),
  (v_h4, '2026-01-11', 7125, 5510, 214, 60, 27, 0.0423),
  (v_h4, '2026-01-12', 7500, 5800, 225, 63, 28, 0.0421);

  -- H5 (posted 2026-01-20): 4200 imp, 135 react, 48 comm, 18 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_h5, '2026-01-20', 840, 620, 27, 10, 4, 0.0488),
  (v_h5, '2026-01-21', 2100, 1550, 68, 24, 9, 0.0481),
  (v_h5, '2026-01-22', 3360, 2480, 108, 38, 14, 0.0476),
  (v_h5, '2026-01-23', 3990, 2945, 128, 46, 17, 0.0479),
  (v_h5, '2026-01-24', 4200, 3100, 135, 48, 18, 0.0479);

  -- G1 (posted 2025-12-18): 1800 imp, 28 react, 12 comm, 5 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_g1, '2025-12-18', 540, 390, 8, 4, 2, 0.0259),
  (v_g1, '2025-12-19', 1170, 845, 18, 8, 3, 0.0248),
  (v_g1, '2025-12-20', 1620, 1170, 25, 11, 5, 0.0253),
  (v_g1, '2025-12-21', 1800, 1300, 28, 12, 5, 0.0250);

  -- G2 (posted 2025-12-27): 1400 imp, 22 react, 8 comm, 4 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_g2, '2025-12-27', 420, 315, 7, 2, 1, 0.0238),
  (v_g2, '2025-12-28', 910, 683, 14, 5, 3, 0.0242),
  (v_g2, '2025-12-29', 1260, 945, 20, 7, 4, 0.0246),
  (v_g2, '2025-12-30', 1400, 1050, 22, 8, 4, 0.0243);

  -- G3 (posted 2026-01-05): 2000 imp, 35 react, 14 comm, 6 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_g3, '2026-01-05', 600, 450, 11, 4, 2, 0.0283),
  (v_g3, '2026-01-06', 1300, 975, 23, 9, 4, 0.0277),
  (v_g3, '2026-01-07', 1800, 1350, 32, 13, 5, 0.0278),
  (v_g3, '2026-01-08', 2000, 1500, 35, 14, 6, 0.0275);

  -- G4 (posted 2026-01-15): 1200 imp, 18 react, 9 comm, 3 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_g4, '2026-01-15', 360, 270, 5, 3, 1, 0.0250),
  (v_g4, '2026-01-16', 780, 585, 12, 6, 2, 0.0256),
  (v_g4, '2026-01-17', 1080, 810, 16, 8, 3, 0.0250),
  (v_g4, '2026-01-18', 1200, 900, 18, 9, 3, 0.0250);

  -- G5 (posted 2026-01-28): 1600 imp, 24 react, 10 comm, 4 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_g5, '2026-01-28', 480, 360, 7, 3, 1, 0.0229),
  (v_g5, '2026-01-29', 1040, 780, 16, 7, 3, 0.0250),
  (v_g5, '2026-01-30', 1440, 1080, 22, 9, 4, 0.0243),
  (v_g5, '2026-01-31', 1600, 1200, 24, 10, 4, 0.0238);

  -- A1 (posted 2025-12-20): 650 imp, 8 react, 3 comm, 1 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_a1, '2025-12-20', 260, 192, 3, 1, 0, 0.0154),
  (v_a1, '2025-12-21', 520, 384, 6, 2, 1, 0.0173),
  (v_a1, '2025-12-22', 650, 480, 8, 3, 1, 0.0185);

  -- A2 (posted 2026-01-02): 900 imp, 12 react, 4 comm, 2 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_a2, '2026-01-02', 360, 272, 5, 2, 1, 0.0222),
  (v_a2, '2026-01-03', 720, 544, 10, 3, 2, 0.0208),
  (v_a2, '2026-01-04', 900, 680, 12, 4, 2, 0.0200);

  -- A3 (posted 2026-01-10): 550 imp, 7 react, 3 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_a3, '2026-01-10', 220, 160, 3, 1, 0, 0.0182),
  (v_a3, '2026-01-11', 440, 320, 6, 2, 0, 0.0182),
  (v_a3, '2026-01-12', 550, 400, 7, 3, 0, 0.0182);

  -- A4 (posted 2026-01-22): 750 imp, 6 react, 2 comm, 1 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_a4, '2026-01-22', 300, 224, 2, 1, 0, 0.0100),
  (v_a4, '2026-01-23', 600, 448, 5, 2, 1, 0.0133),
  (v_a4, '2026-01-24', 750, 560, 6, 2, 1, 0.0120);

  -- A5 (posted 2026-02-03): 480 imp, 5 react, 1 comm, 1 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_a5, '2026-02-03', 192, 140, 2, 0, 0, 0.0104),
  (v_a5, '2026-02-04', 384, 280, 4, 1, 1, 0.0156),
  (v_a5, '2026-02-05', 480, 350, 5, 1, 1, 0.0146);

  -- L1 (posted 2025-12-16): 320 imp, 2 react, 0 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_l1, '2025-12-16', 160, 110, 1, 0, 0, 0.0063),
  (v_l1, '2025-12-17', 272, 187, 2, 0, 0, 0.0074),
  (v_l1, '2025-12-18', 320, 220, 2, 0, 0, 0.0063);

  -- L2 (posted 2025-12-25): 280 imp, 2 react, 0 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_l2, '2025-12-25', 140, 95, 1, 0, 0, 0.0071),
  (v_l2, '2025-12-26', 238, 162, 2, 0, 0, 0.0084),
  (v_l2, '2025-12-27', 280, 190, 2, 0, 0, 0.0071);

  -- L3 (posted 2026-01-12): 420 imp, 3 react, 1 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_l3, '2026-01-12', 210, 150, 2, 0, 0, 0.0095),
  (v_l3, '2026-01-13', 357, 255, 3, 1, 0, 0.0112),
  (v_l3, '2026-01-14', 420, 300, 3, 1, 0, 0.0095);

  -- L4 (posted 2026-01-25): 350 imp, 3 react, 0 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_l4, '2026-01-25', 175, 120, 2, 0, 0, 0.0114),
  (v_l4, '2026-01-26', 298, 204, 3, 0, 0, 0.0101),
  (v_l4, '2026-01-27', 350, 240, 3, 0, 0, 0.0086);

  -- L5 (posted 2026-02-08): 250 imp, 1 react, 0 comm, 0 rep
  INSERT INTO analytics_history (post_id, snapshot_date, impressions, reach, reactions_total, comments_count, reposts_count, engagement_rate) VALUES
  (v_l5, '2026-02-08', 125, 85, 1, 0, 0, 0.0080),
  (v_l5, '2026-02-09', 213, 145, 1, 0, 0, 0.0047),
  (v_l5, '2026-02-10', 250, 170, 1, 0, 0, 0.0040);

  -- ============================================
  -- STATUS HISTORY (6 transitions per post)
  -- NULL→Planned→Drafting→Review→Approved→Scheduled→Posted
  -- ============================================

  -- H1 (posted 2025-12-15)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_h1, NULL, 'Planned', v_owner, '2025-12-10T09:00:00-05:00'),
  (v_h1, 'Planned', 'Drafting', v_owner, '2025-12-11T09:00:00-05:00'),
  (v_h1, 'Drafting', 'Review', v_owner, '2025-12-12T10:00:00-05:00'),
  (v_h1, 'Review', 'Approved', v_owner, '2025-12-13T14:00:00-05:00'),
  (v_h1, 'Approved', 'Scheduled', v_owner, '2025-12-14T16:00:00-05:00'),
  (v_h1, 'Scheduled', 'Posted', v_owner, '2025-12-15T09:00:00-05:00');

  -- H2 (posted 2025-12-22)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_h2, NULL, 'Planned', v_owner, '2025-12-17T09:00:00-05:00'),
  (v_h2, 'Planned', 'Drafting', v_owner, '2025-12-18T09:00:00-05:00'),
  (v_h2, 'Drafting', 'Review', v_owner, '2025-12-19T10:00:00-05:00'),
  (v_h2, 'Review', 'Approved', v_owner, '2025-12-20T14:00:00-05:00'),
  (v_h2, 'Approved', 'Scheduled', v_owner, '2025-12-21T16:00:00-05:00'),
  (v_h2, 'Scheduled', 'Posted', v_owner, '2025-12-22T08:30:00-05:00');

  -- H3 (posted 2025-12-29)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_h3, NULL, 'Planned', v_owner, '2025-12-24T09:00:00-05:00'),
  (v_h3, 'Planned', 'Drafting', v_owner, '2025-12-25T09:00:00-05:00'),
  (v_h3, 'Drafting', 'Review', v_owner, '2025-12-26T10:00:00-05:00'),
  (v_h3, 'Review', 'Approved', v_owner, '2025-12-27T14:00:00-05:00'),
  (v_h3, 'Approved', 'Scheduled', v_owner, '2025-12-28T16:00:00-05:00'),
  (v_h3, 'Scheduled', 'Posted', v_owner, '2025-12-29T10:00:00-05:00');

  -- H4 (posted 2026-01-08)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_h4, NULL, 'Planned', v_owner, '2026-01-03T09:00:00-05:00'),
  (v_h4, 'Planned', 'Drafting', v_owner, '2026-01-04T09:00:00-05:00'),
  (v_h4, 'Drafting', 'Review', v_owner, '2026-01-05T10:00:00-05:00'),
  (v_h4, 'Review', 'Approved', v_owner, '2026-01-06T14:00:00-05:00'),
  (v_h4, 'Approved', 'Scheduled', v_owner, '2026-01-07T16:00:00-05:00'),
  (v_h4, 'Scheduled', 'Posted', v_owner, '2026-01-08T09:15:00-05:00');

  -- H5 (posted 2026-01-20)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_h5, NULL, 'Planned', v_owner, '2026-01-15T09:00:00-05:00'),
  (v_h5, 'Planned', 'Drafting', v_owner, '2026-01-16T09:00:00-05:00'),
  (v_h5, 'Drafting', 'Review', v_owner, '2026-01-17T10:00:00-05:00'),
  (v_h5, 'Review', 'Approved', v_owner, '2026-01-18T14:00:00-05:00'),
  (v_h5, 'Approved', 'Scheduled', v_owner, '2026-01-19T16:00:00-05:00'),
  (v_h5, 'Scheduled', 'Posted', v_owner, '2026-01-20T08:00:00-05:00');

  -- G1 (posted 2025-12-18)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_g1, NULL, 'Planned', v_owner, '2025-12-13T09:00:00-05:00'),
  (v_g1, 'Planned', 'Drafting', v_owner, '2025-12-14T09:00:00-05:00'),
  (v_g1, 'Drafting', 'Review', v_owner, '2025-12-15T10:00:00-05:00'),
  (v_g1, 'Review', 'Approved', v_owner, '2025-12-16T14:00:00-05:00'),
  (v_g1, 'Approved', 'Scheduled', v_owner, '2025-12-17T16:00:00-05:00'),
  (v_g1, 'Scheduled', 'Posted', v_owner, '2025-12-18T09:00:00-05:00');

  -- G2 (posted 2025-12-27)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_g2, NULL, 'Planned', v_owner, '2025-12-22T09:00:00-05:00'),
  (v_g2, 'Planned', 'Drafting', v_owner, '2025-12-23T09:00:00-05:00'),
  (v_g2, 'Drafting', 'Review', v_owner, '2025-12-24T10:00:00-05:00'),
  (v_g2, 'Review', 'Approved', v_owner, '2025-12-25T14:00:00-05:00'),
  (v_g2, 'Approved', 'Scheduled', v_owner, '2025-12-26T16:00:00-05:00'),
  (v_g2, 'Scheduled', 'Posted', v_owner, '2025-12-27T09:30:00-05:00');

  -- G3 (posted 2026-01-05)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_g3, NULL, 'Planned', v_owner, '2025-12-31T09:00:00-05:00'),
  (v_g3, 'Planned', 'Drafting', v_owner, '2026-01-01T09:00:00-05:00'),
  (v_g3, 'Drafting', 'Review', v_owner, '2026-01-02T10:00:00-05:00'),
  (v_g3, 'Review', 'Approved', v_owner, '2026-01-03T14:00:00-05:00'),
  (v_g3, 'Approved', 'Scheduled', v_owner, '2026-01-04T16:00:00-05:00'),
  (v_g3, 'Scheduled', 'Posted', v_owner, '2026-01-05T09:00:00-05:00');

  -- G4 (posted 2026-01-15)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_g4, NULL, 'Planned', v_owner, '2026-01-10T09:00:00-05:00'),
  (v_g4, 'Planned', 'Drafting', v_owner, '2026-01-11T09:00:00-05:00'),
  (v_g4, 'Drafting', 'Review', v_owner, '2026-01-12T10:00:00-05:00'),
  (v_g4, 'Review', 'Approved', v_owner, '2026-01-13T14:00:00-05:00'),
  (v_g4, 'Approved', 'Scheduled', v_owner, '2026-01-14T16:00:00-05:00'),
  (v_g4, 'Scheduled', 'Posted', v_owner, '2026-01-15T08:45:00-05:00');

  -- G5 (posted 2026-01-28)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_g5, NULL, 'Planned', v_owner, '2026-01-23T09:00:00-05:00'),
  (v_g5, 'Planned', 'Drafting', v_owner, '2026-01-24T09:00:00-05:00'),
  (v_g5, 'Drafting', 'Review', v_owner, '2026-01-25T10:00:00-05:00'),
  (v_g5, 'Review', 'Approved', v_owner, '2026-01-26T14:00:00-05:00'),
  (v_g5, 'Approved', 'Scheduled', v_owner, '2026-01-27T16:00:00-05:00'),
  (v_g5, 'Scheduled', 'Posted', v_owner, '2026-01-28T09:00:00-05:00');

  -- A1 (posted 2025-12-20)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_a1, NULL, 'Planned', v_owner, '2025-12-15T09:00:00-05:00'),
  (v_a1, 'Planned', 'Drafting', v_owner, '2025-12-16T09:00:00-05:00'),
  (v_a1, 'Drafting', 'Review', v_owner, '2025-12-17T10:00:00-05:00'),
  (v_a1, 'Review', 'Approved', v_owner, '2025-12-18T14:00:00-05:00'),
  (v_a1, 'Approved', 'Scheduled', v_owner, '2025-12-19T16:00:00-05:00'),
  (v_a1, 'Scheduled', 'Posted', v_owner, '2025-12-20T12:00:00-05:00');

  -- A2 (posted 2026-01-02)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_a2, NULL, 'Planned', v_owner, '2025-12-28T09:00:00-05:00'),
  (v_a2, 'Planned', 'Drafting', v_owner, '2025-12-29T09:00:00-05:00'),
  (v_a2, 'Drafting', 'Review', v_owner, '2025-12-30T10:00:00-05:00'),
  (v_a2, 'Review', 'Approved', v_owner, '2025-12-31T14:00:00-05:00'),
  (v_a2, 'Approved', 'Scheduled', v_owner, '2026-01-01T16:00:00-05:00'),
  (v_a2, 'Scheduled', 'Posted', v_owner, '2026-01-02T09:00:00-05:00');

  -- A3 (posted 2026-01-10)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_a3, NULL, 'Planned', v_owner, '2026-01-05T09:00:00-05:00'),
  (v_a3, 'Planned', 'Drafting', v_owner, '2026-01-06T09:00:00-05:00'),
  (v_a3, 'Drafting', 'Review', v_owner, '2026-01-07T10:00:00-05:00'),
  (v_a3, 'Review', 'Approved', v_owner, '2026-01-08T14:00:00-05:00'),
  (v_a3, 'Approved', 'Scheduled', v_owner, '2026-01-09T16:00:00-05:00'),
  (v_a3, 'Scheduled', 'Posted', v_owner, '2026-01-10T14:00:00-05:00');

  -- A4 (posted 2026-01-22)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_a4, NULL, 'Planned', v_owner, '2026-01-17T09:00:00-05:00'),
  (v_a4, 'Planned', 'Drafting', v_owner, '2026-01-18T09:00:00-05:00'),
  (v_a4, 'Drafting', 'Review', v_owner, '2026-01-19T10:00:00-05:00'),
  (v_a4, 'Review', 'Approved', v_owner, '2026-01-20T14:00:00-05:00'),
  (v_a4, 'Approved', 'Scheduled', v_owner, '2026-01-21T16:00:00-05:00'),
  (v_a4, 'Scheduled', 'Posted', v_owner, '2026-01-22T09:30:00-05:00');

  -- A5 (posted 2026-02-03)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_a5, NULL, 'Planned', v_owner, '2026-01-29T09:00:00-05:00'),
  (v_a5, 'Planned', 'Drafting', v_owner, '2026-01-30T09:00:00-05:00'),
  (v_a5, 'Drafting', 'Review', v_owner, '2026-01-31T10:00:00-05:00'),
  (v_a5, 'Review', 'Approved', v_owner, '2026-02-01T14:00:00-05:00'),
  (v_a5, 'Approved', 'Scheduled', v_owner, '2026-02-02T16:00:00-05:00'),
  (v_a5, 'Scheduled', 'Posted', v_owner, '2026-02-03T09:00:00-05:00');

  -- L1 (posted 2025-12-16)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_l1, NULL, 'Planned', v_owner, '2025-12-11T09:00:00-05:00'),
  (v_l1, 'Planned', 'Drafting', v_owner, '2025-12-12T09:00:00-05:00'),
  (v_l1, 'Drafting', 'Review', v_owner, '2025-12-13T10:00:00-05:00'),
  (v_l1, 'Review', 'Approved', v_owner, '2025-12-14T14:00:00-05:00'),
  (v_l1, 'Approved', 'Scheduled', v_owner, '2025-12-15T16:00:00-05:00'),
  (v_l1, 'Scheduled', 'Posted', v_owner, '2025-12-16T17:00:00-05:00');

  -- L2 (posted 2025-12-25)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_l2, NULL, 'Planned', v_owner, '2025-12-20T09:00:00-05:00'),
  (v_l2, 'Planned', 'Drafting', v_owner, '2025-12-21T09:00:00-05:00'),
  (v_l2, 'Drafting', 'Review', v_owner, '2025-12-22T10:00:00-05:00'),
  (v_l2, 'Review', 'Approved', v_owner, '2025-12-23T14:00:00-05:00'),
  (v_l2, 'Approved', 'Scheduled', v_owner, '2025-12-24T16:00:00-05:00'),
  (v_l2, 'Scheduled', 'Posted', v_owner, '2025-12-25T11:00:00-05:00');

  -- L3 (posted 2026-01-12)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_l3, NULL, 'Planned', v_owner, '2026-01-07T09:00:00-05:00'),
  (v_l3, 'Planned', 'Drafting', v_owner, '2026-01-08T09:00:00-05:00'),
  (v_l3, 'Drafting', 'Review', v_owner, '2026-01-09T10:00:00-05:00'),
  (v_l3, 'Review', 'Approved', v_owner, '2026-01-10T14:00:00-05:00'),
  (v_l3, 'Approved', 'Scheduled', v_owner, '2026-01-11T16:00:00-05:00'),
  (v_l3, 'Scheduled', 'Posted', v_owner, '2026-01-12T16:30:00-05:00');

  -- L4 (posted 2026-01-25)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_l4, NULL, 'Planned', v_owner, '2026-01-20T09:00:00-05:00'),
  (v_l4, 'Planned', 'Drafting', v_owner, '2026-01-21T09:00:00-05:00'),
  (v_l4, 'Drafting', 'Review', v_owner, '2026-01-22T10:00:00-05:00'),
  (v_l4, 'Review', 'Approved', v_owner, '2026-01-23T14:00:00-05:00'),
  (v_l4, 'Approved', 'Scheduled', v_owner, '2026-01-24T16:00:00-05:00'),
  (v_l4, 'Scheduled', 'Posted', v_owner, '2026-01-25T20:00:00-05:00');

  -- L5 (posted 2026-02-08)
  INSERT INTO status_history (post_id, previous_status, new_status, changed_by, changed_at) VALUES
  (v_l5, NULL, 'Planned', v_owner, '2026-02-03T09:00:00-05:00'),
  (v_l5, 'Planned', 'Drafting', v_owner, '2026-02-04T09:00:00-05:00'),
  (v_l5, 'Drafting', 'Review', v_owner, '2026-02-05T10:00:00-05:00'),
  (v_l5, 'Review', 'Approved', v_owner, '2026-02-06T14:00:00-05:00'),
  (v_l5, 'Approved', 'Scheduled', v_owner, '2026-02-07T16:00:00-05:00'),
  (v_l5, 'Scheduled', 'Posted', v_owner, '2026-02-08T18:00:00-05:00');

  RAISE NOTICE 'Fake analytics dataset seeded successfully!';
  RAISE NOTICE 'Posts: 20 | Analytics: 20 | History snapshots: 75 | Status transitions: 120';
END $$;
