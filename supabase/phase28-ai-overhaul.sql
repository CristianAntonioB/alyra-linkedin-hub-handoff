-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Canonical migration: supabase/migrations/20260211000001_phase28_ai_overhaul_fix.sql
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- Phase 28: AI Overhaul — Conversational Chat, Post Frameworks, Enhanced Hooks, Voice Profiles, Swipe File
--
-- This migration covers:
-- A) ai_chat_messages table + posts.ai_chat_session_id
-- B) post_frameworks table + posts.framework_id + 15 seed frameworks
-- C) hook_templates enhancements + 50 seed hooks
-- D) voice_profiles table
-- E) knowledge_base_items swipe file columns

-- ============================================
-- Phase A: AI Chat Messages
-- ============================================

CREATE TABLE IF NOT EXISTS public.ai_chat_messages (
  id            UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id       UUID        REFERENCES public.posts(id) ON DELETE CASCADE,
  session_id    UUID        NOT NULL,
  profile_id    UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role          TEXT        NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content       TEXT        NOT NULL,
  metadata      JSONB       DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_post ON public.ai_chat_messages(post_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_chat_session ON public.ai_chat_messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_chat_profile ON public.ai_chat_messages(profile_id);

ALTER TABLE ai_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own chat messages"
  ON ai_chat_messages FOR SELECT
  USING (profile_id = auth.uid());

CREATE POLICY "Users can insert own chat messages"
  ON ai_chat_messages FOR INSERT
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can delete own chat messages"
  ON ai_chat_messages FOR DELETE
  USING (profile_id = auth.uid());

-- New column on posts for linking to chat session
ALTER TABLE posts ADD COLUMN IF NOT EXISTS ai_chat_session_id UUID;

-- ============================================
-- Phase B: Post Frameworks
-- ============================================

CREATE TABLE IF NOT EXISTS public.post_frameworks (
  id                      UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  name                    TEXT        NOT NULL UNIQUE,
  description             TEXT        NOT NULL,
  category                TEXT        NOT NULL,
  structure               JSONB       NOT NULL,
  example_post            TEXT,
  effectiveness           TEXT,
  hook_types              TEXT[]      DEFAULT '{}',
  recommended_length_words INT        DEFAULT 200,
  sort_order              INT         DEFAULT 0,
  is_active               BOOLEAN     DEFAULT true,
  created_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_frameworks_category ON public.post_frameworks(category);
CREATE INDEX IF NOT EXISTS idx_post_frameworks_active ON public.post_frameworks(is_active, sort_order);

ALTER TABLE post_frameworks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view frameworks"
  ON post_frameworks FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage frameworks"
  ON post_frameworks FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'founder'))
  );

-- New column on posts for linking to framework
ALTER TABLE posts ADD COLUMN IF NOT EXISTS framework_id UUID REFERENCES post_frameworks(id) ON DELETE SET NULL;

-- Seed 15 frameworks
INSERT INTO post_frameworks (name, description, category, structure, effectiveness, hook_types, recommended_length_words, sort_order) VALUES
(
  'AIDA',
  'Attention - Interest - Desire - Action',
  'persuasion',
  '[{"section":"Attention","placeholder":"[Bold hook that stops the scroll]","guidance":"1-2 lines that create curiosity or shock"},{"section":"Interest","placeholder":"[Context and specific details about the problem or opportunity]","guidance":"2-3 lines expanding on why this matters to the reader"},{"section":"Desire","placeholder":"[Paint the transformation or outcome]","guidance":"Show what success looks like with specific results or benefits"},{"section":"Action","placeholder":"[Clear call-to-action]","guidance":"Tell them exactly what to do next — comment, DM, save, click"}]',
  'Classic advertising framework. Mirrors the natural decision-making process from awareness to action.',
  ARRAY['bold_claim','statistic','curiosity'], 200, 1
),
(
  'PAS',
  'Problem - Agitate - Solve',
  'persuasion',
  '[{"section":"Problem","placeholder":"[Identify a specific pain point your audience faces]","guidance":"Name the problem clearly — the reader should think: that is exactly my situation"},{"section":"Agitate","placeholder":"[Make the problem feel urgent and costly]","guidance":"What happens if they do nothing? Twist the knife on the consequences"},{"section":"Solve","placeholder":"[Present your solution with proof]","guidance":"Offer a clear, actionable solution backed by evidence or personal experience"}]',
  'People are more motivated to avoid pain than pursue gain. PAS leverages loss aversion.',
  ARRAY['question','statistic','confession'], 180, 2
),
(
  'Story-Lesson',
  'Personal story with a professional takeaway',
  'storytelling',
  '[{"section":"Setup","placeholder":"[Set the scene — when, where, what was happening]","guidance":"Start with a specific moment in time to draw the reader in"},{"section":"Conflict","placeholder":"[What went wrong or what challenge appeared]","guidance":"Create tension — this is what keeps people reading past the fold"},{"section":"Resolution","placeholder":"[How you resolved it and what happened]","guidance":"The turning point — what changed and what were the results?"},{"section":"Lesson","placeholder":"[The universal takeaway your audience can apply]","guidance":"Connect your personal story to a broader principle they can use"},{"section":"Question","placeholder":"[Invite engagement with a reflective question]","guidance":"Make it about them, not you — ask something they want to answer"}]',
  'Stories are 22x more memorable than facts alone. Vulnerability builds trust and drives engagement.',
  ARRAY['story','confession'], 250, 3
),
(
  'Contrarian',
  'Challenge a widely-held belief',
  'authority',
  '[{"section":"Controversial Claim","placeholder":"[State an opinion that goes against conventional wisdom]","guidance":"Be specific and bold, not vague — name the belief you are challenging"},{"section":"Evidence","placeholder":"[Support your claim with data, experience, or logic]","guidance":"3-5 concrete points that back up your position"},{"section":"Reframe","placeholder":"[Offer a new way of thinking about the issue]","guidance":"Show them a better mental model to replace the old one"},{"section":"Invitation","placeholder":"[Ask for their perspective]","guidance":"Contrarian posts generate engagement when you invite respectful debate"}]',
  'Pattern interrupts are the strongest engagement drivers. People share opinions they agree OR disagree with.',
  ARRAY['contrarian','bold_claim'], 200, 4
),
(
  'Listicle',
  'Numbered tips, steps, or lessons',
  'educational',
  '[{"section":"Hook","placeholder":"[Number + compelling promise: X things/tips/lessons about...]","guidance":"The number in your hook drives clicks — odd numbers perform best"},{"section":"List Items","placeholder":"[Each item: bold title followed by 1-2 line explanation]","guidance":"Use bold text for scanners. Each item should stand alone as valuable"},{"section":"Wrap-up","placeholder":"[Brief closing + CTA]","guidance":"Which item resonated most? Save this for later. Follow for more."}]',
  'Lists are the most-shared format on LinkedIn. They promise clear value upfront and are easy to scan.',
  ARRAY['list','statistic'], 250, 5
),
(
  'How-To',
  'Step-by-step actionable guide',
  'educational',
  '[{"section":"Promise","placeholder":"[What the reader will be able to do after reading this]","guidance":"Be specific about the outcome — avoid vague promises"},{"section":"Why It Matters","placeholder":"[Quick context on why this skill or knowledge is valuable]","guidance":"1-2 lines connecting to their goals or pain points"},{"section":"Steps","placeholder":"[Numbered steps with clear actions]","guidance":"3-7 steps. Each step should be a concrete action, not abstract advice"},{"section":"Pro Tip","placeholder":"[One insider tip that adds extra value]","guidance":"This is the share trigger — something they have not seen elsewhere"},{"section":"CTA","placeholder":"[Call-to-action]","guidance":"Save this post / DM me for the full guide / Follow for more"}]',
  'How-To posts signal expertise and provide immediate utility, driving saves and shares.',
  ARRAY['bold_claim','question','list'], 250, 6
),
(
  'Before-After',
  'Contrast transformation with before and after states',
  'storytelling',
  '[{"section":"Before","placeholder":"[Describe the old reality — struggles, frustrations, status quo]","guidance":"Paint a vivid picture of the pain state using specific details"},{"section":"The Shift","placeholder":"[What changed — the insight, decision, or event]","guidance":"This is your turning point — keep it to 1-2 sentences"},{"section":"After","placeholder":"[Describe the new reality — results, feelings, outcomes]","guidance":"Be specific with numbers, timelines, and tangible results"},{"section":"How","placeholder":"[The key actions that drove the transformation]","guidance":"2-3 actionable steps others can follow to replicate the result"},{"section":"CTA","placeholder":"[Invite them to start their own transformation]","guidance":"What is their first step? Make it easy to begin."}]',
  'Transformation stories activate the aspirational self. Readers project themselves into the After state.',
  ARRAY['story','bold_claim','statistic'], 220, 7
),
(
  'Myth-Buster',
  'Debunk a common misconception',
  'authority',
  '[{"section":"The Myth","placeholder":"[State the common belief: Most people think...]","guidance":"Choose a myth your specific audience believes — the more widespread, the better"},{"section":"Why People Believe It","placeholder":"[Explain why this myth persists]","guidance":"Show empathy — you used to believe it too, or it seems logical on the surface"},{"section":"The Truth","placeholder":"[Present the reality with evidence]","guidance":"Use data, case studies, or firsthand experience to disprove the myth"},{"section":"What To Do Instead","placeholder":"[Actionable alternative approach]","guidance":"Replace the myth with a better framework or strategy"},{"section":"CTA","placeholder":"[Engagement question]","guidance":"What other myths should we bust? What myths did you used to believe?"}]',
  'Myth-busting creates cognitive dissonance, which drives engagement, comments, and sharing.',
  ARRAY['contrarian','question','statistic'], 220, 8
),
(
  'Vulnerability',
  'Share a failure, struggle, or honest moment',
  'storytelling',
  '[{"section":"Honest Admission","placeholder":"[Share something most people in your position would not admit]","guidance":"Start with I or My — make it personal and specific"},{"section":"Context","placeholder":"[What led to this situation]","guidance":"Help them understand how you got here without making excuses"},{"section":"Impact","placeholder":"[How it affected you — emotionally, professionally, financially]","guidance":"Be real but not self-pitying. Show the actual consequences."},{"section":"What I Learned","placeholder":"[The growth that came from this experience]","guidance":"This transforms vulnerability into value — the lesson is key"},{"section":"Encouragement","placeholder":"[A message for others facing the same thing]","guidance":"Lift others up. This is what gets shared and saved."}]',
  'Vulnerability builds trust faster than expertise alone. Research shows it is the birthplace of connection.',
  ARRAY['confession','story'], 230, 9
),
(
  'Repetition',
  'Use repeated phrases for emphasis and rhythm',
  'engagement',
  '[{"section":"Opening","placeholder":"[Set up the repeated phrase pattern]","guidance":"Choose a phrase that will gain power with repetition — short and punchy works best"},{"section":"Repetition Block","placeholder":"[3-5 lines starting with the same phrase, each building on the last]","guidance":"Each line should escalate in impact, specificity, or emotional resonance"},{"section":"Break","placeholder":"[One line that breaks the pattern for emphasis]","guidance":"The pattern break is where your real message lives — make it count"},{"section":"Close","placeholder":"[Summarize and call to action]","guidance":"Land the message and invite engagement"}]',
  'Anaphora creates rhythm and makes content memorable. It is one of the most shareable text formats on LinkedIn.',
  ARRAY['bold_claim','list'], 150, 10
),
(
  'Question-Led',
  'Use rhetorical questions to drive engagement',
  'engagement',
  '[{"section":"Opening Question","placeholder":"[Ask a thought-provoking question that resonates with your audience]","guidance":"The question should make them stop and think — yes, that is exactly what I wonder"},{"section":"Follow-up Questions","placeholder":"[2-3 more questions that deepen the exploration]","guidance":"Each question should build on the last, narrowing the focus"},{"section":"Your Answer","placeholder":"[Share your perspective or insight as the answer]","guidance":"After creating curiosity, deliver value with a clear, specific answer"},{"section":"Flip It Back","placeholder":"[End with a question that invites their response]","guidance":"Make the final question one they WANT to answer in the comments"}]',
  'Questions activate the brain differently than statements. They create an open loop that demands closure.',
  ARRAY['question','curiosity'], 180, 11
),
(
  'Authority',
  'Establish expertise with credentials and results',
  'authority',
  '[{"section":"Credential","placeholder":"[Share a specific result, experience, or qualification]","guidance":"Lead with your most impressive and relevant proof point"},{"section":"Insight","placeholder":"[Share a non-obvious insight that comes from your experience]","guidance":"This is the value — something they cannot Google or find easily"},{"section":"Framework","placeholder":"[Present a simple framework or mental model]","guidance":"Give it a name if possible — named frameworks get shared more"},{"section":"Application","placeholder":"[How they can apply this today]","guidance":"One concrete action step they can take immediately"},{"section":"CTA","placeholder":"[Offer to go deeper]","guidance":"DM me for the full framework / Save this for later"}]',
  'Authority posts build credibility over time. The insight must be genuinely non-obvious to work.',
  ARRAY['bold_claim','statistic'], 200, 12
),
(
  'Observation',
  'Share a keen observation about your industry or audience',
  'engagement',
  '[{"section":"Observation","placeholder":"[I have noticed that... / Something interesting is happening...]","guidance":"Start with a specific, concrete observation you have made recently"},{"section":"Evidence","placeholder":"[What you are seeing that supports this observation]","guidance":"2-3 specific examples, conversations, or data points"},{"section":"Implication","placeholder":"[What this means for your audience]","guidance":"Connect the observation to their daily reality or future decisions"},{"section":"Question","placeholder":"[Are you seeing this too? What is your experience?]","guidance":"Validate their experience and invite discussion"}]',
  'Observation posts position you as someone who pays attention. They generate high comment volume.',
  ARRAY['curiosity','question'], 180, 13
),
(
  'Carousel-Ready',
  'Content structured for carousel or document format',
  'educational',
  '[{"section":"Title Slide","placeholder":"[Bold headline: X Ways/Steps/Secrets to...]","guidance":"This is your hook — it must work as a standalone image that makes people swipe"},{"section":"Slides 2-6","placeholder":"[One point per slide: bold title + 2-3 line explanation]","guidance":"Each slide must deliver standalone value — think of each as a mini-post"},{"section":"Summary Slide","placeholder":"[Recap the key points in bullet form]","guidance":"Serves as a save-worthy reference that people screenshot and share"},{"section":"CTA Slide","placeholder":"[Follow for more / Save this / DM me]","guidance":"Tell them what to do next — be specific"}]',
  'Carousel/document posts get 3x the reach of text posts on average. Structure is everything.',
  ARRAY['list','bold_claim'], 300, 14
),
(
  'Compare-Contrast',
  'Side-by-side comparison of two approaches, mindsets, or eras',
  'engagement',
  '[{"section":"Setup","placeholder":"[Name the two things being compared]","guidance":"Frame it as old vs new, wrong vs right, junior vs senior, or approach A vs B"},{"section":"Side A","placeholder":"[Describe the first approach with specific characteristics]","guidance":"3-5 bullet points or short lines that paint a clear picture"},{"section":"Side B","placeholder":"[Describe the second approach with specific characteristics]","guidance":"Mirror the structure of Side A for easy visual comparison"},{"section":"Verdict","placeholder":"[Which one wins and why]","guidance":"Take a clear position — fence-sitting does not drive engagement"},{"section":"CTA","placeholder":"[Which side are you on?]","guidance":"Invite people to pick sides and share their reasoning"}]',
  'Comparison posts leverage the contrast principle — differences are easier to process than absolutes.',
  ARRAY['contrarian','list','bold_claim'], 200, 15
)
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- Phase C: Enhanced Hook Templates
-- ============================================

ALTER TABLE hook_templates ADD COLUMN IF NOT EXISTS formula TEXT;
ALTER TABLE hook_templates ADD COLUMN IF NOT EXISTS variables TEXT[] DEFAULT '{}';
ALTER TABLE hook_templates ADD COLUMN IF NOT EXISTS persuasion_principle TEXT;
ALTER TABLE hook_templates ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0;

-- Seed 50+ enhanced hook templates across 8 categories
-- Categories: Story, Viral, Creative, Contrarian, Question, Statistic, Success, Vulnerability

INSERT INTO hook_templates (category, template_text, formula, variables, example_usage, persuasion_principle, sort_order, is_active) VALUES
-- STORY hooks (1-7)
('Story', 'Last [time period], I [specific event]. It changed everything.', 'Last [time_period], I [event]. It changed everything.', ARRAY['time_period','event'], 'Last Tuesday, I lost my biggest client. It changed everything.', 'Open loops create curiosity. Specificity builds credibility.', 1, true),
('Story', 'Nobody told me [lesson] when I started [activity].', 'Nobody told me [lesson] when I started [activity].', ARRAY['lesson','activity'], 'Nobody told me that networking matters more than skill when I started freelancing.', 'Implied insider knowledge creates the feeling of gaining access to hidden truth.', 2, true),
('Story', 'I spent [time] doing [activity]. Here is what I wish I knew from day one.', 'I spent [time] doing [activity]. Here is what I wish I knew from day one.', ARRAY['time','activity'], 'I spent 5 years building startups. Here is what I wish I knew from day one.', 'Hindsight hooks promise distilled wisdom and shortcut learning.', 3, true),
('Story', 'The day I [event], everything about [area] made sense.', 'The day I [event], everything about [area] made sense.', ARRAY['event','area'], 'The day I got fired, everything about leadership made sense.', 'Epiphany moments are irresistible — readers want to experience the same breakthrough.', 4, true),
('Story', 'I almost [drastic action] because of [reason]. Then [turning point].', 'I almost [drastic_action] because of [reason]. Then [turning_point].', ARRAY['drastic_action','reason','turning_point'], 'I almost quit my job because of burnout. Then my mentor said 5 words that changed everything.', 'Near-miss narratives create dramatic tension and emotional investment.', 5, true),
('Story', '3 years ago, I was [old state]. Today, I [new state].', '3 years ago, I was [old_state]. Today, I [new_state].', ARRAY['old_state','new_state'], '3 years ago, I was making $40K. Today, I run a 7-figure agency.', 'Transformation hooks activate the aspirational self and promise a roadmap.', 6, true),
('Story', 'My biggest [area] failure taught me [lesson].', 'My biggest [area] failure taught me [lesson].', ARRAY['area','lesson'], 'My biggest hiring failure taught me that culture fit beats skill every time.', 'Failure stories build trust through vulnerability and signal authentic expertise.', 7, true),

-- VIRAL hooks (8-14)
('Viral', 'Stop [common action]. Start [better action].', 'Stop [common_action]. Start [better_action].', ARRAY['common_action','better_action'], 'Stop networking at events. Start building in public.', 'Direct commands create urgency. Contrast between stop/start is easy to process.', 8, true),
('Viral', '[Number]% of [group] do [action]. Only [number]% do [better action].', '[percent]% of [group] do [action]. Only [better_percent]% do [better_action].', ARRAY['percent','group','action','better_percent','better_action'], '90% of founders focus on features. Only 10% focus on distribution.', 'Statistics create authority. The gap between percentages creates curiosity.', 9, true),
('Viral', 'Unpopular opinion: [bold statement].', 'Unpopular opinion: [bold_statement].', ARRAY['bold_statement'], 'Unpopular opinion: Cold outreach is dead and most salespeople know it.', 'Labeling something unpopular gives permission to agree or disagree publicly.', 10, true),
('Viral', 'If you [condition], you need to hear this.', 'If you [condition], you need to hear this.', ARRAY['condition'], 'If you are a manager who promotes based on tenure, you need to hear this.', 'Conditional hooks self-select the audience and create personal relevance.', 11, true),
('Viral', 'I asked [number] [experts] one question. Their answers were surprising.', 'I asked [number] [experts] one question. Their answers were surprising.', ARRAY['number','experts'], 'I asked 50 CEOs one question about hiring. Their answers were surprising.', 'Aggregated wisdom promises rare insight. The surprise element creates an open loop.', 12, true),
('Viral', 'The [industry] is broken. Here is why.', 'The [industry] is broken. Here is why.', ARRAY['industry'], 'The recruiting industry is broken. Here is why.', 'Systemic criticism signals insider knowledge and invites passionate agreement.', 13, true),
('Viral', 'This [thing] changed my [area] forever. And it is free.', 'This [thing] changed my [area] forever. And it is free.', ARRAY['thing','area'], 'This one framework changed my leadership forever. And it is free.', 'Value + free is the strongest combination for saves and shares.', 14, true),

-- CREATIVE hooks (15-20)
('Creative', 'What if [profession] treated [activity] like [unexpected comparison]?', 'What if [profession] treated [activity] like [comparison]?', ARRAY['profession','activity','comparison'], 'What if managers treated feedback like coaches treat halftime talks?', 'Unexpected comparisons create novel mental connections that demand exploration.', 15, true),
('Creative', 'The best [professionals] I know all have one thing in common.', 'The best [professionals] I know all have one thing in common.', ARRAY['professionals'], 'The best founders I know all have one thing in common.', 'Withholding the common trait creates a powerful curiosity gap.', 16, true),
('Creative', 'Delete [common tool]. Try [alternative] instead. Thank me later.', 'Delete [common_tool]. Try [alternative] instead. Thank me later.', ARRAY['common_tool','alternative'], 'Delete your to-do list app. Try a calendar-blocking system instead. Thank me later.', 'Provocative instructions challenge habits. The casual closer builds rapport.', 17, true),
('Creative', 'Your [thing] is not the problem. Your [real problem] is.', 'Your [thing] is not the problem. Your [real_problem] is.', ARRAY['thing','real_problem'], 'Your strategy is not the problem. Your execution speed is.', 'Reframing problems challenges assumptions and positions you as an expert diagnostician.', 18, true),
('Creative', 'I replaced [old habit] with [new habit]. The results were wild.', 'I replaced [old_habit] with [new_habit]. The results were wild.', ARRAY['old_habit','new_habit'], 'I replaced morning email with morning writing. The results were wild.', 'Habit swaps are actionable and relatable. The vague tease drives reading.', 19, true),
('Creative', '[Simple thing] is the most underrated [skill/tool] in [industry].', '[simple_thing] is the most underrated [category] in [industry].', ARRAY['simple_thing','category','industry'], 'Listening is the most underrated sales skill in B2B.', 'Underrated claims promise contrarian wisdom that gives the reader an edge.', 20, true),

-- CONTRARIAN hooks (21-27)
('Contrarian', 'Everyone says [common advice]. They are wrong.', 'Everyone says [common_advice]. They are wrong.', ARRAY['common_advice'], 'Everyone says you need a morning routine. They are wrong.', 'Directly opposing consensus creates tension and positions you as a truth-teller.', 21, true),
('Contrarian', 'The worst advice I ever got: [bad advice].', 'The worst advice I ever got: [bad_advice].', ARRAY['bad_advice'], 'The worst advice I ever got: Follow your passion.', 'Bad advice stories combine storytelling with contrarian positioning.', 22, true),
('Contrarian', '[Popular thing] is overrated. Here is what actually works.', '[popular_thing] is overrated. Here is what actually works.', ARRAY['popular_thing'], 'Hustle culture is overrated. Here is what actually works.', 'Overrated claims create curiosity about the alternative. People love being contrarian.', 23, true),
('Contrarian', 'I stopped [popular practice] and my [metric] increased by [amount].', 'I stopped [practice] and my [metric] increased by [amount].', ARRAY['practice','metric','amount'], 'I stopped posting daily and my engagement increased by 40%.', 'Counter-intuitive results with specific metrics create irresistible curiosity.', 24, true),
('Contrarian', 'Hot take: [bold opinion about industry norm].', 'Hot take: [bold_opinion].', ARRAY['bold_opinion'], 'Hot take: Most company values are performative and everyone knows it.', 'Hot take framing gives permission to be bold and signals authentic thinking.', 25, true),
('Contrarian', 'The [number] [things] that are killing your [goal] (and nobody talks about them).', 'The [number] [things] that are killing your [goal] (and nobody talks about them).', ARRAY['number','things','goal'], 'The 3 habits that are killing your productivity (and nobody talks about them).', 'Hidden dangers create urgency. The secrecy element implies insider knowledge.', 26, true),
('Contrarian', 'You do not need [thing everyone says you need]. You need [actual need].', 'You do not need [popular_need]. You need [actual_need].', ARRAY['popular_need','actual_need'], 'You do not need more followers. You need better conversations.', 'Replacing a popular goal with a deeper one positions you as wise and unconventional.', 27, true),

-- QUESTION hooks (28-34)
('Question', 'What would happen if you [bold action] for [time period]?', 'What would happen if you [bold_action] for [time_period]?', ARRAY['bold_action','time_period'], 'What would happen if you said no to every meeting for 30 days?', 'Hypothetical questions engage imagination and create mental simulations.', 28, true),
('Question', 'Why do [successful people] do [unexpected thing] while most [group] do [common thing]?', 'Why do [successful_people] do [unexpected_thing] while most [group] do [common_thing]?', ARRAY['successful_people','unexpected_thing','group','common_thing'], 'Why do top CEOs read fiction while most executives only read business books?', 'Comparison questions create aspirational curiosity and promise an insight gap.', 29, true),
('Question', 'What is the one thing you would change about [industry/role]?', 'What is the one thing you would change about [topic]?', ARRAY['topic'], 'What is the one thing you would change about how we hire engineers?', 'Direct questions with constrained answers drive high comment volume.', 30, true),
('Question', 'Are you a [type A] or a [type B]?', 'Are you a [type_a] or a [type_b]?', ARRAY['type_a','type_b'], 'Are you a builder or an optimizer?', 'Binary choice questions are irresistible because everyone wants to self-categorize.', 31, true),
('Question', 'What does [concept] actually mean in [year/context]?', 'What does [concept] actually mean in [context]?', ARRAY['concept','context'], 'What does work-life balance actually mean in 2026?', 'Questioning definitions challenges assumptions and invites fresh perspectives.', 32, true),
('Question', 'How many of you have experienced [specific situation]?', 'How many of you have experienced [situation]?', ARRAY['situation'], 'How many of you have been ghosted after a final-round interview?', 'Shared experience questions build community and drive comment engagement.', 33, true),
('Question', 'If you could go back and tell your [younger self] one thing about [topic], what would it be?', 'If you could go back and tell your [younger_self] one thing about [topic], what would it be?', ARRAY['younger_self','topic'], 'If you could go back and tell your 25-year-old self one thing about career growth, what would it be?', 'Nostalgia hooks combined with wisdom-sharing create emotional engagement.', 34, true),

-- STATISTIC hooks (35-41)
('Statistic', '[Surprising number] of [group] will [action] this year. Are you one of them?', '[number] of [group] will [action] this year. Are you one of them?', ARRAY['number','group','action'], '67% of professionals will change careers this year. Are you one of them?', 'Statistics create authority. The personal question creates self-reflection.', 35, true),
('Statistic', 'I analyzed [number] [things] and found [insight].', 'I analyzed [number] [things] and found [insight].', ARRAY['number','things','insight'], 'I analyzed 1,000 LinkedIn posts and found that posts under 150 words get 2x engagement.', 'Original research signals expertise and promises exclusive, data-backed insights.', 36, true),
('Statistic', 'It takes [number] [unit] to [achieve outcome]. Most people quit at [lesser number].', 'It takes [number] [unit] to [outcome]. Most people quit at [quit_number].', ARRAY['number','unit','outcome','quit_number'], 'It takes 200 cold emails to land 1 enterprise client. Most people quit at 20.', 'Perseverance stats combine motivation with reality, creating both urgency and inspiration.', 37, true),
('Statistic', 'The average [professional] spends [time] on [activity]. Top performers spend [different time] on [better activity].', 'The average [professional] spends [time] on [activity]. Top performers spend [better_time] on [better_activity].', ARRAY['professional','time','activity','better_time','better_activity'], 'The average manager spends 60% of their day in meetings. Top performers spend 60% in deep work.', 'Performance gap statistics create aspirational urgency and promise a competitive advantage.', 38, true),
('Statistic', '[Number] [unit] ago, I had [starting point]. Today: [current result].', '[number] [unit] ago, I had [starting_point]. Today: [current_result].', ARRAY['number','unit','starting_point','current_result'], '18 months ago, I had 0 followers. Today: 50K and a 6-figure business.', 'Concrete numbers in transformation stories create believable aspiration.', 39, true),
('Statistic', 'Companies that [specific action] see [percentage]% improvement in [metric].', 'Companies that [action] see [percentage]% improvement in [metric].', ARRAY['action','percentage','metric'], 'Companies that invest in employee development see 24% higher profit margins.', 'Business impact statistics appeal to decision-makers and get reshared by leaders.', 40, true),
('Statistic', 'Only [small number]% of [group] do [action]. It is their biggest advantage.', 'Only [percent]% of [group] do [action]. It is their biggest advantage.', ARRAY['percent','group','action'], 'Only 3% of salespeople follow up more than 3 times. It is their biggest advantage.', 'Small percentage hooks promise a competitive edge for those willing to act differently.', 41, true),

-- SUCCESS hooks (42-47)
('Success', 'How I went from [starting point] to [achievement] in [timeframe].', 'How I went from [start] to [achievement] in [timeframe].', ARRAY['start','achievement','timeframe'], 'How I went from 0 to 10,000 newsletter subscribers in 6 months.', 'Specific transformation with timeframe creates a replicable blueprint promise.', 42, true),
('Success', 'The [number]-step process that [generated result].', 'The [number]-step process that [result].', ARRAY['number','result'], 'The 4-step process that generated $200K in consulting revenue.', 'Numbered processes promise actionable frameworks with proven results.', 43, true),
('Success', 'I did [specific action] every day for [time period]. Here are the results.', 'I did [action] every day for [time_period]. Here are the results.', ARRAY['action','time_period'], 'I wrote on LinkedIn every day for 90 days. Here are the results.', 'Daily practice experiments create curiosity about compound effects.', 44, true),
('Success', 'One decision changed my entire [area]. Here is what it was.', 'One decision changed my entire [area]. Here is what it was.', ARRAY['area'], 'One decision changed my entire career trajectory. Here is what it was.', 'Single-decision hooks promise a high-leverage insight worth knowing.', 45, true),
('Success', 'The [tool/strategy] behind my [impressive result].', 'The [tool_or_strategy] behind my [result].', ARRAY['tool_or_strategy','result'], 'The content strategy behind my 500% audience growth.', 'Behind-the-scenes hooks promise insider access to proven methods.', 46, true),
('Success', '[Achievement] was not luck. It was [specific system].', '[achievement] was not luck. It was [system].', ARRAY['achievement','system'], 'Getting promoted twice in one year was not luck. It was a visibility system.', 'Luck vs system framing positions success as learnable and replicable.', 47, true),

-- VULNERABILITY hooks (48-54)
('Vulnerability', 'I got [setback] and it was the best thing that happened to me.', 'I got [setback] and it was the best thing that happened to me.', ARRAY['setback'], 'I got rejected from my dream job and it was the best thing that happened to me.', 'Reframing setbacks as positive creates curiosity about the transformation.', 48, true),
('Vulnerability', 'Here is what nobody tells you about [achievement/role].', 'Here is what nobody tells you about [topic].', ARRAY['topic'], 'Here is what nobody tells you about becoming a VP.', 'Hidden truth hooks promise authentic insider perspective others withhold.', 49, true),
('Vulnerability', 'I used to [old behavior]. I am embarrassed to admit it.', 'I used to [old_behavior]. I am embarrassed to admit it.', ARRAY['old_behavior'], 'I used to measure my worth by hours worked. I am embarrassed to admit it.', 'Embarrassment signals authentic self-awareness and invites empathetic connection.', 50, true),
('Vulnerability', 'The hardest conversation I ever had at work was about [topic].', 'The hardest conversation I ever had at work was about [topic].', ARRAY['topic'], 'The hardest conversation I ever had at work was about letting go of my co-founder.', 'Difficulty hooks promise emotional depth and lessons from high-stakes situations.', 51, true),
('Vulnerability', 'I failed at [thing] [number] times before [success].', 'I failed at [thing] [number] times before [success].', ARRAY['thing','number','success'], 'I failed at launching a product 4 times before building one that made $1M.', 'Failure count hooks normalize struggle and make success feel achievable.', 52, true),
('Vulnerability', 'Confession: I [surprising admission about professional life].', 'Confession: I [admission].', ARRAY['admission'], 'Confession: I still get nervous before every client presentation.', 'Confession framing creates intimacy and breaks the LinkedIn perfection culture.', 53, true),
('Vulnerability', 'If I am being honest, [uncomfortable truth about industry/role].', 'If I am being honest, [uncomfortable_truth].', ARRAY['uncomfortable_truth'], 'If I am being honest, most marketing advice on LinkedIn is recycled nonsense.', 'Honesty signaling combined with industry criticism creates bold authenticity.', 54, true)
ON CONFLICT DO NOTHING;

-- ============================================
-- Phase D: Voice Profiles
-- ============================================

CREATE TABLE IF NOT EXISTS public.voice_profiles (
  id              UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id      UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  voice_data      JSONB       NOT NULL DEFAULT '{}',
  posts_analyzed  INT         DEFAULT 0,
  last_trained_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voice_profiles_profile ON public.voice_profiles(profile_id);

ALTER TABLE voice_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own voice profile"
  ON voice_profiles FOR SELECT
  USING (profile_id = auth.uid());

CREATE POLICY "Users can insert own voice profile"
  ON voice_profiles FOR INSERT
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update own voice profile"
  ON voice_profiles FOR UPDATE
  USING (profile_id = auth.uid());

-- ============================================
-- Phase E: Swipe File (extend Knowledge Base)
-- ============================================

ALTER TABLE knowledge_base_items ADD COLUMN IF NOT EXISTS is_swipe_file BOOLEAN DEFAULT false;
ALTER TABLE knowledge_base_items ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE knowledge_base_items ADD COLUMN IF NOT EXISTS source_author TEXT;
ALTER TABLE knowledge_base_items ADD COLUMN IF NOT EXISTS inspiration_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_kb_items_swipe
  ON knowledge_base_items(is_swipe_file) WHERE is_swipe_file = true;
