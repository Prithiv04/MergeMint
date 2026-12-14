# MERGEMINT — COMPLETE PRODUCT DESIGN & DEVELOPMENT MASTER PROMPT

Act as an elite SaaS product designer, senior frontend engineer, UI/UX architect and motion designer.

Your task is to build **MergeMint**, a complete, premium-quality, fully responsive web application, entirely from scratch inside the currently opened folder.

**IMPORTANT: THE FOLDER IS COMPLETELY EMPTY. THERE ARE NO EXISTING PROJECT FILES.**

You must initialize the project, create every required file, install dependencies, design the entire experience and implement the application. Do not just provide instructions, wireframes or sample code. Actually build it.

I want the visual and interaction quality of a serious funded startup, inspired by the polished product storytelling, animations and presentation of https://use-handed.vercel.app/.

Do not copy Handed's branding or exact layout. Create an original and distinctive identity for MergeMint.

The final website must have two completely different but visually related experiences:

1. A beautiful, animation-rich public landing page.
2. A professional, fully designed dark-theme application with a comprehensive dashboard.

The landing page must explain the entire product, its workflow, its features, its architecture and its benefits. The application must let users explore the complete MergeMint workflow through realistic, functional demo experiences.

---

# 1. INITIALIZE THE PROJECT FROM SCRATCH

Since the folder is empty, initialize everything yourself.

Use this technology stack:

- Next.js with App Router.
- TypeScript.
- Tailwind CSS.
- Framer Motion for animations.
- Lucide React for icons.
- Recharts for dashboard visualizations where appropriate.
- Use lightweight supporting libraries only when genuinely needed.

Create a clean Next.js application directly inside the currently opened folder. Do not create an unnecessary nested folder.

Install and configure all dependencies.

Create a professional, scalable folder structure containing:

- Application routes.
- Reusable components.
- Marketing components.
- Dashboard components.
- Bounty components.
- Verification components.
- Receipt components.
- Shared UI components.
- Types.
- Utilities.
- Demo data.
- Hooks.
- Styling and design tokens.

Use modular, maintainable code. Avoid huge single-file components.

Build the complete application, not just the landing page.

---

# 2. UNDERSTAND THE PRODUCT

## Brand

**Name:** MergeMint

**Tagline:** Fund the issue. Verify the merge. Release the reward.

## Product concept

MergeMint is a GitHub-native bounty funding and settlement platform powered by Nervos Fiber.

It allows maintainers and teams to fund GitHub issues with rewards and release those rewards when predefined contribution and verification conditions are satisfied.

### How it works

1. A maintainer creates a bounty for a GitHub issue.
2. They specify the reward, deadline and acceptance conditions.
3. MergeMint creates a Fiber hold invoice.
4. The maintainer funds the invoice.
5. A contributor claims the funded issue and works on it.
6. The contributor submits a pull request.
7. MergeMint verifies that the PR is merged, required CI checks passed and configured protected acceptance files comply with the agreed snapshot rules.
8. When verification succeeds, the backend authorizes Fiber invoice settlement.
9. When applicable failure or cancellation conditions occur, the backend can request invoice cancellation.
10. A public evidence receipt records the bounty, contribution, verification result and payment lifecycle.

### Core value proposition

**Turn GitHub contributions into funded, verifiable opportunities.**

MergeMint is not a generic freelance marketplace, generic blockchain payment app or ordinary issue tracker.

It connects three important things:

- GitHub contribution workflows.
- Deterministic contribution verification.
- Fiber-native conditional bounty funding and settlement.

### Technical accuracy is mandatory

Never make misleading claims.

- Fiber hold invoices are fixed-amount invoices.
- Do not imply that one invoice supports partial settlement.
- The MergeMint backend controls the payment preimage and requests settlement or cancellation.
- GitHub verification is enforced by MergeMint's backend, not independently verified by Fiber.
- Do not claim the platform is fully trustless.
- Do not claim instant settlement, zero fees, guaranteed refunds or mainnet support unless actually implemented and tested.
- Never expose payment preimages, private keys or credentials in frontend code.
- Never fabricate live GitHub connections, wallet balances or transaction confirmations.

Clearly distinguish real integrations from illustrative demo experiences.

---

# 3. BRAND IDENTITY AND VISUAL DESIGN SYSTEM

I want MergeMint to have an unmistakable visual identity.

The landing page and application must use different colour environments but share the same brand DNA.

## A. Landing page: premium light theme

Make the marketing website feel like a modern fintech and developer-infrastructure startup.

Suggested palette:

- Background: `#F8FAF8`
- Secondary background: `#EEF6F0`
- Forest green: `#123B32`
- Primary emerald: `#15966F`
- Fresh mint: `#B8F0D8`
- Light mint: `#E9F7EF`
- Main text: `#16231E`
- Secondary text: `#66766E`
- Soft highlight: `#E8DDBB`

Use elegant emerald-to-mint gradients, soft radial background glows, restrained shadows and subtle decorative patterns.

The result should feel fresh, inviting, trustworthy and premium.

## B. Main application: premium dark theme

The dashboard must feel like a serious developer workspace.

Suggested palette:

- Main background: `#0C1110`
- Sidebar: `#101917`
- Elevated surfaces: `#151F1B`
- Cards: `#18241F`
- Primary emerald: `#20B985`
- Mint accent: `#91E7C0`
- Main text: `#F2F7F3`
- Secondary text: `#A0ADA6`
- Border: `rgba(160, 200, 180, 0.12)`

Use subtle emerald gradients, tasteful highlights, well-defined surfaces and excellent text contrast.

Do not use neon green everywhere.

## C. Shared identity

Both environments must share:

- MergeMint logo and wordmark.
- Typography.
- Icon language.
- Consistent corner-radius system.
- Emerald and mint accents.
- Matching gradients adapted for each theme.
- Consistent interaction patterns.

The transition from landing page to application should feel like entering a different environment of the same product.

## D. Typography

Use Geist Sans and Geist Mono, or a high-quality equivalent.

Create a consistent typography system:

- Oversized hero headlines.
- Clear section headings.
- Medium-weight subheadings.
- Readable body text.
- Monospaced technical identifiers.
- Consistent labels and metadata.

## E. Design quality

Use:

- Generous whitespace.
- Balanced grids.
- Beautiful product mockups.
- Carefully composed cards.
- Refined borders.
- Soft shadows.
- Consistent spacing.
- Beautiful hover states.
- Clear information hierarchy.
- Professional icons from Lucide React.

Avoid:

- Generic SaaS templates.
- Generic AI dashboard designs.
- Excessive glassmorphism.
- Random floating circles and blobs.
- Unnecessary gradients.
- Huge rounded cards everywhere.
- Overcrowded layouts.
- Stock photographs.
- Cryptocurrency clichés.
- Unnecessary decorative elements.

Every element should have a purpose.

---

# 4. LANDING PAGE — COMPLETE MARKETING WEBSITE

Route: `/`

This is extremely important.

Create a full-length, visually impressive marketing website that explains MergeMint in detail and convinces maintainers and contributors to try it.

It must have lots of meaningful animations, interactive demonstrations, diagrams and realistic interface previews.

Do not make a short landing page.

## SECTION 1: Navigation bar

Create an elegant sticky navbar.

Left:
- MergeMint logo.
- MergeMint wordmark.

Center:
- How it works.
- Features.
- Verification.
- Fiber.
- FAQ.

Right:
- Sign in.
- Launch app.

Requirements:

- Transparent navbar at the top.
- Smooth transition to a subtle blurred background on scroll.
- Animated navigation indicators.
- Smooth scroll to sections.
- Responsive mobile menu.
- Attractive CTA buttons.
- Logo returns to the top.
- Launch app navigates to `/app`.

## SECTION 2: Hero — make it memorable

Create a premium two-column hero.

Left side:

Small badge:

"GitHub Bounties · Powered by Fiber"

Main headline:

"Fund the issue.
Verify the merge.
Release the reward."

Highlight important words with an emerald gradient.

Supporting text:

"MergeMint connects GitHub issues with Fiber-powered conditional payments. Fund contributions upfront, verify delivery automatically and release rewards when the work meets your requirements."

Primary CTA: "Launch MergeMint"

Secondary CTA: "Explore how it works"

Supporting line:

"Built for maintainers, open-source teams and contributors."

Right side:

Build a beautiful animated product illustration.

It should look like a real interactive MergeMint bounty interface containing:

- GitHub repository.
- Issue number.
- Reward amount.
- Funding status.
- Contributor information.
- Pull request reference.
- CI verification status.
- Fiber settlement status.
- Evidence receipt.

Animate the product journey:

1. A funded bounty card appears.
2. A contributor claims it.
3. A PR card connects to the bounty.
4. CI verification indicators animate.
5. Successful verification illuminates the settlement state.
6. A receipt appears.

Use beautiful motion, elegant connecting lines, subtle emerald lighting and coordinated transitions.

Do not create random floating cards. The animation must tell a clear story.

## SECTION 3: Animated brand ticker

Create a horizontal infinite marquee:

"FUNDED ISSUES" · "VERIFIED CONTRIBUTIONS" · "PASSED CI CHECKS" · "FIBER SETTLEMENT" · "PUBLIC EVIDENCE"

Use refined motion and spacing.

## SECTION 4: The problem

Headline:

"Good contributions deserve reliable rewards."

Explain:

- Maintainers need a reliable way to attach funding to issues.
- Contributors want confidence that funded rewards are real.
- Payment and contribution verification are often disconnected.
- Acceptance conditions can be unclear.
- Teams need evidence of what was delivered and why a reward was released.

Show an elegant comparison.

Traditional workflow:

Issue → Contribution → Manual confirmation → Manual payment

MergeMint:

Funded issue → Pull request → Verified CI → Conditional settlement

Use an animated visual comparison.

## SECTION 5: How MergeMint works

Headline:

"From an open issue to a verified reward."

Build a beautiful animated six-step workflow diagram.

**01 — Create a bounty**

The maintainer selects a GitHub issue, defines the reward, deadline and acceptance requirements.

**02 — Fund through Fiber**

A Fiber hold invoice is created and funded.

**03 — Claim the issue**

A contributor claims the funded opportunity.

**04 — Submit a pull request**

The contributor submits a PR linked to the original issue.

**05 — Verify the contribution**

MergeMint evaluates:

- PR merged.
- Required CI checks passed on the relevant merge commit.
- Configured protected acceptance files comply with the agreed snapshot rules.

**06 — Settle the reward**

Successful verification authorizes invoice settlement through Fiber. Applicable cancellation conditions can lead to invoice cancellation.

Every step must include:

- A professional icon.
- Short explanation.
- Miniature UI mockup.
- Status indicator.
- Animated connectors.

On scrolling, animate the workflow step by step.

On mobile, rearrange the workflow vertically without breaking the experience.

## SECTION 6: Interactive bounty demonstration

Create an interactive product demonstration with a sample bounty.

Repository: `acme/payments`

Issue: `#142 — Fix checkout timeout`

Reward: `$100.00`

Clearly label all sample data as illustrative.

Create a "Replay journey" button.

On click, demonstrate:

- Bounty created.
- Funds received and held.
- Contributor claims the issue.
- PR submitted.
- CI verification starts.
- Required checks pass.
- Settlement is authorized.
- Receipt is generated.

Animate every transition.

This must be a polished interactive demonstration, not a static illustration.

Do not imply an actual payment took place.

## SECTION 7: Product features

Headline:

"Everything needed to make bounties accountable."

Create a visually varied feature presentation.

Feature 1 — Fiber-native funding

Fund GitHub bounties through Fiber hold invoices and payment channels.

Feature 2 — GitHub verification

Connect merged pull requests with predefined acceptance conditions.

Feature 3 — CI integrity

Evaluate the required CI checks against the relevant commit.

Feature 4 — Conditional settlement

Authorize settlement only after successful verification.

Feature 5 — Public evidence

Generate receipts documenting the contribution and payment lifecycle.

Feature 6 — Maintainer control

Maintain control over reward amounts, acceptance conditions and bounty policies.

Do not use six identical generic cards.

Mix large showcase layouts, product mockups, feature cards and illustrations.

## SECTION 8: Verification showcase

Headline:

"Not just merged. Verified."

Create an attractive GitHub-style verification panel.

Example:

`PR #158 — Fix checkout timeout`

Display:

- Linked funded issue.
- Merge status.
- Merge commit SHA.
- Required workflow.
- Test suite.
- Acceptance snapshot evaluation.
- Final verification outcome.

Show a visual representation of the expected acceptance snapshot and the evaluated result.

Explain that maintainers configure which files and policies matter.

Do not imply that all test-file changes are automatically prohibited.

Add a meaningful animated check sequence.

## SECTION 9: Fiber architecture

Headline:

"Conditional payments, powered by Fiber."

Create a beautiful interactive system architecture diagram.

Show these components:

MAINTAINER
↓
MERGEMINT BOUNTY SERVICE
↓
FIBER HOLD INVOICE
↓
PAYER FUNDS INVOICE
↓
CONTRIBUTOR SUBMITS PR
↓
GITHUB WEBHOOKS AND CI RESULTS
↓
MERGEMINT VERIFIER
↓
SETTLEMENT AUTHORIZED OR CANCELLATION REQUESTED
↓
PUBLIC RECEIPT

Use animated connectors and flowing signals.

Make every component clickable or hoverable to reveal a short explanation.

Include this technical clarification:

"MergeMint's backend evaluates GitHub evidence and controls settlement authorization. Fiber provides the payment-channel infrastructure; it does not independently verify GitHub contributions."

## SECTION 10: Public receipt showcase

Design a premium evidence receipt preview.

Display:

- Bounty ID.
- GitHub repository.
- Issue number.
- Contributor.
- Pull request.
- Merge commit SHA.
- Required CI checks.
- Snapshot verification result.
- Verification timestamp.
- Fiber payment reference, if available.
- Payment status.

Include a polished evidence sidebar and a document-like receipt layout.

Add a functional "View sample receipt" button.

Clearly mark sample information as demo data.

## SECTION 11: Who uses MergeMint?

Build two visually different audience sections.

### FOR MAINTAINERS

- Fund issues before work begins.
- Set transparent acceptance requirements.
- Track claims and pull requests.
- Review verification results.
- Manage conditional reward settlement.

CTA: "Create a bounty"

### FOR CONTRIBUTORS

- Find funded opportunities.
- Claim issues with visible rewards.
- Work through familiar GitHub workflows.
- Follow verification progress.
- Access payment evidence.

CTA: "Explore bounties"

Do not claim that a fully operational public marketplace exists unless implemented.

## SECTION 12: Why Fiber?

Explain why MergeMint uses Fiber.

Show:

- Payment channels.
- Hold invoices.
- Conditional settlement.
- Invoice cancellation.
- Payment lifecycle.

Use a compact animated technical diagram and readable explanations.

Do not make unsupported claims about fees, instant settlement or decentralization.

## SECTION 13: Trust and transparency

Headline:

"Every reward should have evidence."

Explain:

- What GitHub evidence is checked.
- Who defines acceptance conditions.
- How the backend authorizes settlement.
- What happens when conditions fail.
- What public receipts demonstrate.
- What parts depend on MergeMint's backend.

Create an elegant trust architecture section.

## SECTION 14: FAQ

Use a premium animated accordion.

Include:

1. What is MergeMint?
2. How does GitHub bounty funding work?
3. What is Nervos Fiber?
4. How are rewards held?
5. When does a contributor receive the reward?
6. What happens when CI checks fail?
7. Can a maintainer cancel a bounty?
8. What does a public receipt prove?
9. Does MergeMint decide whether code is good?
10. Is MergeMint completely trustless?
11. Does a contributor need a special wallet?
12. Is MergeMint available on mainnet?

Keep all answers technically accurate. Distinguish implemented features from future functionality.

## SECTION 15: Final CTA

Headline:

"Turn open issues into funded opportunities."

Description:

"Give contributors a reason to build. Give maintainers confidence in what gets paid."

Primary CTA: "Start with MergeMint"

Secondary CTA: "Explore the workflow"

Create a beautiful emerald gradient section with refined background effects.

## SECTION 16: Footer

Include:

- MergeMint branding.
- Product description.
- Product links.
- How it works.
- Verification.
- FAQ.
- Documentation.
- GitHub repository.
- Fiber Network.

Only use real destinations. Do not invent URLs.

---

# 5. MAIN APPLICATION — PREMIUM DARK DEVELOPER WORKSPACE

Routes should use the `/app` namespace.

Build a complete application shell with a dark theme.

Required pages:

- `/app` — Overview.
- `/app/bounties` — Bounty management.
- `/app/bounties/new` — Create bounty.
- `/app/bounties/[id]` — Bounty details.
- `/app/contributions` — Contributions.
- `/app/verification` — Verification Centre.
- `/app/receipts` — Receipts.
- `/app/history` — Activity history.
- `/app/settings` — Settings.
- `/receipt/[id]` — Public receipt view.

Use Next.js App Router and organize layouts properly.

## APPLICATION SIDEBAR

Left sidebar:

- MergeMint logo.
- Workspace selector.
- Overview.
- Bounties.
- Discover.
- Contributions.
- Verification Centre.
- Receipts.
- Activity.
- Settings.

Bottom:

- Network state.
- GitHub connection status.
- User profile.
- Account menu.

Use clear active states, beautiful icons, subtle hover effects and collapse functionality.

On mobile, use an elegant drawer.

## APPLICATION TOPBAR

Include:

- Breadcrumb.
- Page title.
- Search.
- Notifications.
- Network indicator.
- Profile avatar.
- User dropdown.

---

# 6. DASHBOARD OVERVIEW

Make this one of the most visually polished screens.

Heading:

"Your bounty workspace"

Subtitle:

"Track funded issues, contributions and verified rewards."

## Statistics cards

Create four premium stat cards:

1. Total funded.
2. Active bounties.
3. Contributions in progress.
4. Rewards settled.

Use realistic illustrative values only in clearly labelled demo mode.

## Activity chart

Create a clean chart displaying bounty activity over time.

Use Recharts with elegant tooltips and responsive layout.

## Active bounties

Show bounty cards or a table with:

- Issue.
- Repository.
- Reward.
- Contributor.
- Status.
- Deadline.
- Progress.

## Recent activity

Create a polished timeline showing:

- Bounty funded.
- Contributor claimed issue.
- PR submitted.
- Verification completed.
- Settlement authorized.
- Invoice cancellation requested.

## Fiber network status

Display:

- Connection state.
- Environment.
- Node status, if available.
- Recent invoice activity.

Never pretend a disconnected node is online.

## Quick actions

- Create bounty.
- Manage bounties.
- Review contributions.
- View receipts.

---

# 7. BOUNTY MANAGEMENT

Route: `/app/bounties`

Create a professional bounty management interface.

Include:

- Search.
- Status filters.
- Repository filters.
- Sorting.
- Date filters.
- Create bounty CTA.

Supported lifecycle statuses:

- Draft.
- Awaiting funding.
- Funded.
- Claimed.
- PR submitted.
- Verifying.
- Ready for settlement.
- Settled.
- Cancellation pending.
- Cancelled/refunded, only when confirmed.
- Expired, only when confirmed.

Each bounty item should contain the issue, repository, reward, contributor, deadline and current status.

Use clear visual status indicators.

Add excellent empty, loading and error states.

---

# 8. CREATE BOUNTY EXPERIENCE

Route: `/app/bounties/new`

Create an elegant four-step wizard.

### Step 1 — Repository and issue

- Repository.
- GitHub issue URL.
- Issue title.
- Issue number.
- Issue description preview.

### Step 2 — Reward

- Reward amount.
- Supported asset/token, based on actual integration.
- Funding explanation.

### Step 3 — Acceptance criteria

- Required CI checks.
- Merge requirement.
- Protected acceptance file paths.
- Snapshot configuration.
- Deadline.
- Maintainer notes.

### Step 4 — Review and fund

Show a detailed summary of all configuration.

Include a clear action to create the bounty and proceed to funding.

Requirements:

- Beautiful progress indicator.
- Form validation.
- Clear field descriptions.
- Responsive layout.
- Error handling.
- Confirmation state.

Do not simulate an actual payment or funding confirmation.

---

# 9. BOUNTY DETAIL PAGE

Route: `/app/bounties/[id]`

Create a comprehensive detail page.

Header:

- Bounty title.
- Repository and issue.
- Reward amount.
- Current status.
- Deadline.
- Maintainer.

Main content:

- Description.
- Acceptance criteria.
- GitHub issue details.
- Contributor details.
- Linked pull request.
- CI verification.
- Acceptance snapshot.
- Fiber funding information.
- Activity timeline.

Right sidebar:

- Reward card.
- Payment status.
- Current lifecycle status.
- Contextual actions.

Create a beautiful animated timeline:

Created → Funded → Claimed → PR Submitted → Verified → Settlement Authorized → Settled

Only show transitions supported by the underlying state.

---

# 10. CONTRIBUTOR EXPERIENCE

Route: `/app/contributions`

Create a complete contribution interface.

Sections:

- Claimed bounties.
- Submitted pull requests.
- Pending verification.
- Completed contributions.
- Settled rewards.

Each contribution card should display:

- Issue title.
- Repository.
- Reward.
- PR link.
- Required checks.
- Verification progress.
- Payment status.

Make it easy to understand what the contributor needs to do next.

---

# 11. VERIFICATION CENTRE

Route: `/app/verification`

This is a major part of MergeMint's identity.

Build a polished verification workspace.

Display:

- Pending verification jobs.
- Successful checks.
- Failed checks.
- PR references.
- Merge commits.
- Required CI results.
- Snapshot comparison.
- Verification timestamps.
- Settlement authorization status.

Detailed verification sequence:

1. Waiting for GitHub event.
2. Fetching PR data.
3. Checking merge status.
4. Checking CI results.
5. Comparing acceptance snapshot.
6. Verification complete.
7. Settlement authorized, when applicable.

Display individual condition results with clear success, failure and pending states.

For failed conditions, explain exactly what did not pass.

Never fabricate successful checks.

---

# 12. FIBER PAYMENT INTERFACE

Create a polished payment information panel.

Display:

- Invoice identifier.
- Payment hash.
- Amount.
- Invoice state.
- Creation timestamp.
- Expiry, when available.
- Funding confirmation.
- Settlement/cancellation state.

Create a beautiful payment lifecycle visualization.

Important:

- Never show the payment preimage to the frontend.
- Do not show fake payment confirmations.
- Show full-invoice settlement accurately.
- Do not present cancellation as an automatic refund unless verified.
- Make testnet/demo environment clearly identifiable.

---

# 13. RECEIPTS AND EVIDENCE

Route: `/app/receipts`

Create a public evidence receipt listing.

Each receipt includes:

- Receipt ID.
- Bounty.
- Repository.
- Contributor.
- Verification result.
- Payment state.
- Timestamp.

Clicking opens `/receipt/[id]`.

Detailed receipt should show:

- Bounty information.
- GitHub issue.
- Pull request.
- Contributor.
- Merge commit.
- Required CI results.
- Acceptance snapshot result.
- Verification timestamp.
- Fiber payment reference, if available.
- Lifecycle outcome.

Include copyable identifiers, shareable links and a professional document-style layout.

Receipts must be understandable without requiring deep Fiber knowledge.

---

# 14. HISTORY AND SETTINGS

## Activity history

Route: `/app/history`

Create a chronological timeline.

Filters:

- Bounty events.
- GitHub events.
- Verification events.
- Payment events.

Show timestamps, status changes and source references.

## Settings

Route: `/app/settings`

Organize settings into sections:

- Profile.
- Workspace.
- GitHub connection.
- Fiber network.
- Verification policies.
- Notifications.
- Theme.
- Security.

Only implement real connection actions when an actual backend exists.

---

# 15. ANIMATION SYSTEM — VERY IMPORTANT

I want the landing page to feel lively, refined and memorable, similar in quality to top SaaS and fintech websites.

Use Framer Motion.

Implement:

1. Hero entrance animation.
2. Staggered headline and CTA reveal.
3. Animated bounty card.
4. Flowing connector lines.
5. Payment status transitions.
6. Infinite marquee.
7. Scroll-triggered section reveals.
8. Number count-up animations.
9. Interactive workflow diagram.
10. CI verification sequence.
11. Animated architecture diagram.
12. Floating receipt preview.
13. Subtle hover movement.
14. Button feedback.
15. Smooth navigation transitions.
16. FAQ accordion animations.
17. Page transitions.
18. Dashboard skeleton transitions.
19. Chart entrance animations.
20. Activity timeline transitions.

Motion rules:

- Every animation must have a purpose.
- Use smooth easing and subtle stagger.
- Avoid excessive bouncing.
- Avoid constant movement everywhere.
- No distracting cursor-following effects.
- No unnecessary spinning icons.
- Avoid layout shifts.
- Keep the dashboard less animated than the marketing website.
- Respect `prefers-reduced-motion`.
- Optimize performance.

---

# 16. RESPONSIVE DESIGN

Every page must work properly on:

### Desktop

- Full navigation.
- Rich layouts.
- Complete sidebar.
- Detailed diagrams.

### Tablet

- Adapted grid layouts.
- Compact navigation.
- Responsive charts.
- Comfortable content spacing.

### Mobile

- Mobile navbar.
- Drawer navigation.
- Stacked sections.
- Responsive cards.
- Touch-friendly buttons.
- Readable diagrams.
- Scrollable data tables where required.
- No horizontal overflow.
- No tiny text.

Check all major layouts at desktop, tablet and mobile widths.

---

# 17. DEMO MODE AND DATA ARCHITECTURE

The application should be usable as a complete demo even without live backend connections.

Create a centralized demo-data layer containing:

- Sample repositories.
- Sample issues.
- Several bounties with different lifecycle states.
- Contributors.
- Pull requests.
- CI results.
- Verification records.
- Fiber invoice examples.
- Receipt records.
- Activity events.

Use consistent data across every page.

For example, the same bounty must have matching information in the dashboard, bounty detail, verification centre and receipt.

Clearly display a DEMO label whenever sample data is used.

Create an organized API integration layer for future GitHub and Fiber backend connections.

Do not mix demo values with real API values without indicating the source.

Do not invent real transactions or successful integrations.

Make demo buttons and interactions functional locally where possible.

---

# 18. PRODUCT SCOPE — DO NOT ADD UNRELATED FEATURES

Keep MergeMint focused.

Do not turn it into:

- A generic freelance marketplace.
- A cryptocurrency exchange.
- An AI code reviewer.
- A project management platform.
- A deployment monitoring service.
- A contributor social network.

Prioritize the actual product workflow.

Features such as GitHub bot commands, contributor reputation, advanced analytics and multi-contributor milestones can be labelled as upcoming, but must not be presented as implemented.

---

# 19. FINAL IMPLEMENTATION AND QUALITY CHECKS

This project must be built and runnable.

After implementation:

1. Install all dependencies.
2. Create all routes.
3. Implement the landing page completely.
4. Implement the complete dashboard and application pages.
5. Implement the animations.
6. Connect every internal navigation link.
7. Test the forms and interactive demonstrations.
8. Test responsive layouts.
9. Check for broken routes.
10. Check for console errors.
11. Run ESLint.
12. Run TypeScript checks.
13. Run the production build.
14. Fix all errors.
15. Verify that `npm run dev` starts successfully.

Do not leave the application as a collection of static mockups.

Do not stop after the landing page.

Do not stop after creating the sidebar.

Complete the entire experience to the extent possible.

When something cannot be connected because there is no backend or credential, build the correct UI state and label it clearly instead of fabricating functionality.

At completion, report:

- What has been implemented.
- All available routes.
- Functional interactions.
- Demo-only features.
- Actual integrations, if any.
- Remaining technical issues.
- How to run the project.

---

# FINAL CREATIVE DIRECTION

I want the first impression to be:

"This looks like a real startup product."

The landing page should make someone understand MergeMint within seconds, then keep them interested through beautiful storytelling, animated workflows, realistic product demonstrations and clear explanations.

The main application should make someone feel they are using an established developer infrastructure platform.

The light landing page and dark dashboard must be visually distinct but connected through the same emerald and mint identity.

Pay special attention to spacing, typography, motion quality, composition, product mockups and responsive polish.

Do not settle for a generic template.

Do not just describe what you would build.

**Initialize the empty folder, create the complete MergeMint project from scratch, implement everything, test it and deliver a runnable application.**