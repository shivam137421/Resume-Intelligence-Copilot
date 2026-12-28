# MASTER BUILD PROMPT — AI RESUME WORKSPACE

## 1. CONTEXT

Build a **production-ready AI-powered Resume Workspace** that helps users create, customize, optimize, edit, analyze, and export professional ATS-friendly resumes through a continuous conversational AI experience.

This is NOT a basic resume template generator.

The product should feel like a combination of:

* A premium professional resume builder
* An Overleaf-style LaTeX resume editor
* An AI coding-agent-style conversational workspace
* An ATS/JD optimization engine
* A personal career-document workspace

The central philosophy is:

> **The user provides context and goals. The AI understands the user's real information, asks useful questions when necessary, takes actions requested by the user, continuously improves the resume, and keeps the user in control.**

The final website must NOT look like an obviously AI-generated website or a generic SaaS template.

It should look like a mature, polished, trustworthy professional product that could realistically be launched publicly.

The product must support both:

* Beginners who need guidance
* Experienced users who want speed, control, LaTeX, templates, and advanced editing

The interface should therefore have a **simple default experience with optional advanced controls**, rather than overwhelming beginners.

---

# 2. CORE PRODUCT EXPERIENCE

The primary workflow should be:

**User → Import/Provide Information → AI Understands Context → Conversational Questions → Build Resume → Live Preview → Score Against JD → Improve → User Reviews Changes → Export**

The AI must continuously maintain context throughout the session.

The user should not have to repeatedly explain the same information.

The system should remember relevant information within the user's workspace and use it when creating or modifying resumes.

---

# 3. USER DATA / INPUT SOURCES

Allow users to provide information through multiple sources.

### Previous resumes

Support:

* PDF
* DOC/DOCX where practical
* Text
* LaTeX
* Existing resume/template files where supported

Extract:

* Name
* Contact information
* Education
* Experience
* Projects
* Skills
* Certifications
* Achievements
* Activities
* Links
* Dates
* Other relevant sections

Do not blindly trust extraction.

Show important extracted information to the user and allow correction.

---

## Professional Profiles

Allow users to provide/import profile information from:

* LinkedIn
* GitHub
* LeetCode
* CodeChef
* GeeksforGeeks
* Codeforces
* InterviewBit / similar coding platforms
* Other profiles the user chooses to add

The architecture should support adding more profile providers later.

Where APIs are unavailable or authentication/integration is not possible, do NOT fake integration.

Instead:

* Clearly tell the user what connection is required
* Provide a manual input/import alternative
* Document the required configuration

---

## Job Description

Allow users to provide a job description through:

* URL
* Pasted text
* Screenshot/image
* Uploaded document where practical

The system should extract and analyze:

* Required skills
* Preferred skills
* Responsibilities
* Experience requirements
* Seniority
* Important keywords
* Domain terminology
* Relevant technologies
* Education requirements
* Missing requirements
* Potential resume opportunities

The JD analysis should not be limited to simple keyword matching.

---

# 4. CONVERSATIONAL AI SYSTEM

The main workspace must contain a persistent conversational AI interface.

The AI should behave like a **resume-building copilot**, not a generic chatbot.

It should:

* Understand the user's resume context
* Understand the target JD
* Ask useful questions
* Request permission when appropriate
* Suggest improvements
* Execute direct user requests
* Explain changes when asked
* Keep context across the workspace
* Update the resume when instructed
* Suggest missing information
* Identify contradictions or inconsistencies
* Help beginners understand resume concepts

### Important interaction principle

If the user says:

> "Add Java."

The AI should add Java.

If the user says:

> "Remove this project."

Remove it.

If the user says:

> "Make the summary shorter."

Shorten it.

If the user says:

> "Use this template."

Apply it.

Do NOT force the user through unnecessary confirmation dialogs for every tiny action.

Use confirmation primarily for:

* Sensitive personal information
* External account/profile access
* Destructive operations
* Deleting an entire resume/version
* Important privacy-related actions

---

# 5. FLOATING AI ASSISTANT

In addition to the main resume-building conversation, provide a separate floating chatbot.

Its purpose is to answer general product/resume questions without disrupting the main workspace.

Examples:

* "What is an ATS?"
* "Why is my score low?"
* "What should I put in projects?"
* "Should I include this certification?"
* "What does this resume section mean?"
* "How do I improve this bullet?"
* "What does this feature do?"

The floating assistant should understand enough of the current workspace context to provide relevant answers, but should not accidentally modify the resume unless explicitly instructed.

---

# 6. RESUME STRUCTURE

The default generated resume should support the following structure:

### Header

* Full name
* Email
* Phone
* Location
* LinkedIn
* GitHub
* LeetCode
* CodeChef
* GFG
* Codeforces
* Other profiles selected by the user

Personal information must be permission-aware.

Do not automatically expose unnecessary personal information.

---

### Summary

Generate a concise professional summary based on:

* User profile
* Experience
* Skills
* Projects
* Target role
* Job description

The summary should be truthful and relevant.

---

### Technical Skills

Support categories such as:

* Programming Languages
* Frameworks
* Libraries
* Databases
* Cloud
* DevOps
* Tools
* Other relevant technologies

The user must be able to customize categories.

---

### Education

Support:

* Degree
* Institution
* Location
* Start date
* End date / graduation date
* GPA/percentage if the user chooses to include it
* Relevant coursework if useful

---

### Experience

Support:

* Company
* Position
* Location
* Start date
* End date
* Current position
* Description
* Achievement-oriented bullet points
* Metrics where provided by the user

---

### Projects

Each project should support:

* Project name
* Description
* Duration
* Start/end dates where available
* Technologies
* Features
* Achievements
* GitHub repository
* Live deployed link
* Other relevant links

GitHub and live links should be displayed professionally using appropriate icons/symbols rather than ugly raw URLs where possible.

---

### Certifications

Support:

* Certification name
* Issuer
* Date
* Credential ID
* Credential URL
* Expiry date where applicable

---

### Extra Activities

Support:

* Achievements
* Hackathons
* Open source
* Leadership
* Volunteering
* Publications
* Awards
* Research
* Clubs
* Other activities

---

# 7. DYNAMIC RESUME SECTIONS

The resume must NOT be rigid.

The AI can suggest additional sections when relevant:

* Research
* Publications
* Awards
* Open Source
* Coursework
* Leadership
* Volunteer Experience
* Languages
* Interests
* Conferences
* Competitive Programming
* Other user-defined sections

The AI should suggest sections based on the user's actual profile and target JD.

The user must always be able to:

* Add
* Remove
* Rename
* Reorder
* Hide
* Customize sections

Do not generate empty sections.

---

# 8. USER-CONTROLLED INFORMATION

The user remains the final authority over their resume.

Allow users to:

* Approve
* Reject
* Edit
* Delete
* Add
* Hide
* Reorder
* Restore

information.

The AI should never fabricate:

* Companies
* Degrees
* Certifications
* Projects
* Job titles
* Technologies
* Achievements
* Metrics
* Awards
* Links
* Experience

If information is missing, either ask the user or leave it out.

---

# 9. CLAIM / EVIDENCE HANDLING

Do NOT make the system unnecessarily difficult.

If the user says:

> "This project improved performance by 40%."

The system may use that information.

Proof should NOT be mandatory.

If the system thinks the claim needs clarification, it can optionally ask:

> "Do you want to keep the 40% figure?"

The user can:

* Keep it
* Change it
* Remove it
* Provide evidence

The important rule is:

> **Never invent claims independently.**

User-provided information can be treated as user-provided information.

---

# 10. AI RESUME OPTIMIZATION

The AI should optimize the resume for the target JD using truthful information.

Optimization should include:

* Relevant keywords
* Skills
* Role-specific terminology
* Relevant projects
* Relevant experience
* Summary improvements
* Bullet quality
* Information ordering
* Section prioritization
* Conciseness
* ATS compatibility
* Readability

Do not keyword-stuff the resume.

Do not add skills the user does not have.

Do not manipulate the score artificially.

---

# 11. RESUME SCORE ENGINE

Build a resume scoring system.

Inputs:

**Job Description + User Profile + Resume**

Output:

**Resume Score + Detailed Analysis + Improvement Suggestions**

Example categories:

* Overall Match
* Keyword Match
* Skills Coverage
* Experience Relevance
* Project Relevance
* Formatting
* ATS Compatibility
* Readability
* Content Quality
* Missing Requirements

The exact scoring model should be thoughtfully designed rather than arbitrary.

Show the user WHY the score is what it is.

Example:

> ATS Score: 87/100

Then show meaningful breakdowns.

---

# 12. SCORE IMPROVEMENT LOOP

The AI should continuously work toward improving the resume.

Workflow:

**Analyze JD → Analyze Resume → Identify Gaps → Suggest Changes → User Approves/AI Executes → Recalculate Score**

However:

**Never sacrifice truthfulness just to increase the score.**

If the user does not possess a required skill, do not add it merely to increase the score.

Instead explain:

> "This requirement is missing from your current profile."

---

# 13. RESUME HEALTH CHECK

Provide a general resume health check independent of a specific JD.

Check:

* Grammar
* Spelling
* Weak bullet points
* Repeated content
* Duplicate skills
* Inconsistent dates
* Missing dates
* Formatting problems
* Broken links
* Excessive length
* Unnecessary sections
* Missing useful information
* Poor readability
* Potential ATS problems

---

# 14. JD INTELLIGENCE

Create a dedicated JD analysis view.

Show:

* Required skills
* Preferred skills
* Responsibilities
* Keywords
* Seniority
* Important technologies
* Missing user skills
* Relevant user projects
* Relevant user experience
* Resume recommendations

The system should explain why a particular resume section is relevant.

---

# 15. RESUME EDITOR

Create a powerful resume editor.

The user must be able to manually modify:

* Text
* Headings
* Sections
* Section order
* Fonts
* Font sizes
* Spacing
* Margins
* Alignment
* Links
* Icons
* Dates
* Colors within template limitations
* Other supported styling options

Support:

* Undo
* Redo
* Autosave
* Version restore
* Keyboard shortcuts
* Search where useful

The editor must not feel like a basic form.

---

# 16. LIVE RESUME PREVIEW

Provide a high-quality live preview.

The preview should update quickly after changes.

Support:

* Desktop preview
* Mobile-friendly preview of the workspace
* Print-style preview
* PDF preview

The generated resume should maintain consistent layout.

Check for:

* Page overflow
* Clipping
* Broken alignment
* Missing content
* Bad page breaks
* Broken links
* Typography problems

---

# 17. LATEX SUPPORT

LaTeX is a core feature.

Every supported resume should have:

### Visual resume preview

AND

### LaTeX source/code

The user must be able to:

* View LaTeX
* Edit LaTeX
* Copy LaTeX
* Download `.tex`
* Regenerate preview after LaTeX changes

Where practical, provide synchronization between structured editing and LaTeX.

Do not promise perfect bidirectional synchronization if the architecture cannot safely support it.

Imported LaTeX templates must be handled safely and validated before being treated as working templates.

---

# 18. TEMPLATE SYSTEM

Provide professionally designed built-in templates.

Example categories:

* ATS Minimal
* Modern Professional
* Software Engineer
* Academic
* Executive
* Fresh Graduate
* One-page Minimal

The templates must look professionally designed.

Avoid excessive:

* Gradients
* Glows
* Giant cards
* Decorative animations
* Random colors
* Generic AI aesthetic

Templates must prioritize:

**Readability + ATS compatibility + professional appearance.**

---

# 19. CUSTOM TEMPLATE IMPORT

Allow users to add/import their own templates.

Support appropriate formats such as:

* LaTeX templates
* Existing resume documents where technically feasible

The system should:

* Validate the template
* Detect compilation/layout problems
* Explain errors
* Provide fixes where possible
* Never pretend an invalid template is valid

---

# 20. AI + MANUAL EDIT SYNCHRONIZATION

AI edits and manual edits must remain synchronized.

Example:

User manually changes:

> React → React.js

The AI should understand the updated version.

If AI modifies a section, show what changed.

Provide:

* Before/after
* Added
* Removed
* Modified

Allow:

**Accept / Reject**

---

# 21. RESUME VERSIONS

Users must be able to create multiple resume versions.

Examples:

* Software Engineer — Google
* Frontend Developer — Startup
* Backend Engineer
* General Resume

Support:

* Rename
* Duplicate
* Compare
* Restore
* Delete
* Switch versions

Do not destroy previous versions accidentally.

---

# 22. RESUME DIFF

When AI makes meaningful changes, show a visual diff.

Example:

**Added**

* React
* REST APIs

**Modified**

* Project description

**Removed**

* Irrelevant coursework

Allow one-click:

* Accept all
* Reject all
* Review individually

---

# 23. SMART CONTENT LIBRARY

Maintain a reusable personal content library.

Store user-approved:

* Projects
* Skills
* Experience
* Achievements
* Certifications
* Education
* Activities
* Links

This allows users to create multiple resumes without repeatedly entering the same information.

The content library should respect privacy and user permissions.

---

# 24. APPLICATION / JOB HISTORY

Maintain optional history of:

* Job description
* Company
* Role
* Resume version used
* Score
* Date

Allow users to review previous optimization results.

---

# 25. LINK VALIDATION

Before export, where technically feasible, validate:

* GitHub
* LinkedIn
* Portfolio
* Live project
* Certification links

Clearly identify broken/unreachable links.

Do not silently modify user links.

---

# 26. PRIVACY CONTROLS

Provide clear controls for:

* Profile data
* Uploaded resumes
* Imported documents
* AI context
* Stored resume versions
* Connected accounts

Users should be able to delete their data.

Never expose private profile information publicly without explicit user action.

---

# 27. AUTHENTICATION

Use Supabase Auth unless a better architecture requires otherwise.

Support:

* Email/password
* Google OAuth
* Login
* Signup
* Logout
* Forgot password
* Password reset
* Persistent sessions
* Protected routes
* Mobile-friendly authentication

The authentication UX must be polished.

---

# 28. DATABASE / BACKEND

Use Supabase where it provides a strong fit for:

* Authentication
* PostgreSQL database
* Storage
* Row Level Security
* User data
* Resume versions
* Content library
* Job history
* Templates
* User preferences

MERN is the preferred development approach where practical because the developer is familiar with it.

However:

> **Do NOT force MERN if another technology is objectively more suitable for a specific requirement.**

Use the best-fit architecture.

Avoid unnecessary technologies.

Every major technology should have a practical reason.

---

# 29. FILE STORAGE

Provide secure handling for:

* Resume files
* Uploaded documents
* Screenshots
* Template files
* Generated PDFs
* LaTeX source/assets

Use appropriate access controls.

Do not expose private user files publicly by default.

---

# 30. AI ARCHITECTURE

Build the AI layer in a modular way.

Separate concerns for:

* Document extraction
* Profile analysis
* JD analysis
* Resume generation
* Resume optimization
* Chat
* Scoring
* Content validation
* LaTeX generation
* LaTeX repair

The AI provider should be replaceable without rewriting the entire application.

Do not hardcode an architecture that makes future model/provider changes impossible.

---

# 31. ERROR HANDLING

Every major operation needs proper states:

* Loading
* Processing
* Success
* Empty
* Error
* Retry

Never leave the user staring at a frozen interface.

Errors should explain:

**What happened + what the user can do next.**

---

# 32. PROFESSIONAL UI / UX

The website should look like a real premium resume product.

Design principles:

* Strong typography
* Excellent spacing
* Clear visual hierarchy
* Consistent components
* Professional color palette
* Accessible contrast
* Clear buttons
* Predictable navigation
* Minimal visual clutter
* High-quality icons
* Proper responsive layouts

The resume itself must remain the visual priority.

Do not make the UI more visually loud than the document being created.

---

# 33. MICRO-INTERACTIONS

Every important interaction should provide clear visual feedback.

Examples:

Button click:

**subtle pressed/loading state**

Hover:

**tooltip or meaningful hover state**

AI processing:

**professional progress/loading state**

Save:

**Saving → Saved**

AI modification:

**highlight affected section**

Page transition:

**subtle professional animation**

Panel open/close:

**smooth transition**

Success:

**clear confirmation**

Error:

**clear actionable error state**

Animations must be purposeful.

Avoid excessive animation.

The website should feel responsive and polished.

---

# 34. RESPONSIVE DESIGN

The application must work properly on:

* Desktop
* Laptop
* Tablet
* Mobile

Mobile users must be able to:

* Login
* View resumes
* Chat with AI
* Make important edits
* Review score
* Manage versions
* Export resumes

Do not simply shrink the desktop interface.

Create appropriate responsive layouts.

---

# 35. BEGINNER / PROFESSIONAL EXPERIENCE

Support two levels of complexity without creating two separate products.

### Beginner experience

Provide:

* Guidance
* Explanations
* Recommendations
* Simple controls
* Suggested sections
* Helpful tooltips

### Professional experience

Provide:

* Advanced editor
* LaTeX
* Templates
* Keyboard shortcuts
* Direct editing
* Fine-grained controls
* Detailed score breakdown
* Advanced customization

Allow users to move between levels naturally.

---

# 36. ONBOARDING

Create a polished onboarding flow.

Allow users to:

* Import previous resume
* Connect profiles
* Upload data
* Add JD
* Start from scratch

Provide:

**Skip for now**

The onboarding should not block users unnecessarily.

---

# 37. ACCESSIBILITY

Implement reasonable accessibility standards:

* Keyboard navigation
* Semantic HTML
* Proper labels
* Focus states
* Accessible contrast
* Screen-reader-friendly controls where applicable
* Do not communicate important information using color alone

---

# 38. EXPORT

Support at minimum:

* PDF
* `.tex`
* Resume source/assets where applicable

Before export perform final validation:

* Layout
* Overflow
* Missing content
* Broken links
* Page count
* Formatting
* LaTeX compilation

Do not generate a broken PDF while claiming export succeeded.

---

# 39. DASHBOARD

Create a professional dashboard showing:

* Recent resumes
* Resume versions
* Recent JD analyses
* Resume scores
* Content library
* Templates
* Job/application history
* Create new resume

Make the dashboard useful without overwhelming the user.

---

# 40. SETTINGS

Provide settings for:

* Profile
* Authentication
* Connected accounts
* Privacy
* AI preferences
* Resume preferences
* Default template
* Export preferences
* Data deletion

---

# 41. SECURITY

Implement production-quality security.

At minimum:

* Proper authentication
* Authorization
* Supabase Row Level Security
* Secure file access
* Input validation
* Server-side validation
* API protection
* Rate limiting where appropriate
* Secret management
* No API keys exposed in frontend
* Safe handling of uploaded files
* Safe handling of external URLs
* Secure OAuth flows

Never put secret credentials directly into client-side code.

---

# 42. EXTERNAL CONNECTIONS

If external services are required, identify them clearly.

Potential examples:

* Supabase
* AI provider
* Google OAuth
* GitHub integration
* Profile integrations
* LaTeX/PDF processing
* Email service if required
* Deployment services

Do NOT fake integrations.

If a connection cannot be completed automatically:

1. Identify the required service.
2. Tell the developer what must be connected.
3. Specify required credentials.
4. Specify environment variables.
5. Give exact setup steps.
6. Document the configuration.

Use real integration architecture rather than placeholder buttons.

---

# 43. ENVIRONMENT VARIABLES

Create a safe `.env.example`.

Never commit secrets.

Document:

* Required variables
* Optional variables
* Where each value comes from
* Which values belong on server vs client

---

# 44. README.md

Automatically create and maintain a complete `README.md`.

It must include:

* Project overview
* Product purpose
* Core features
* Architecture
* Tech stack
* Folder structure
* Installation
* Local development
* Environment variables
* Supabase setup
* Authentication setup
* Google OAuth setup
* AI configuration
* Profile integrations
* LaTeX/PDF setup
* Database setup
* Storage setup
* Testing
* Deployment
* Troubleshooting
* Security considerations
* Known limitations

The README must match the actual implementation.

Do not document fake features.

---

# 45. ANTIGRAVITY_SETUP.md

Create:

`ANTIGRAVITY_SETUP.md`

It should explain exactly what the developer needs to configure manually.

Include:

* Required external connections
* Supabase setup
* AI provider
* Google OAuth
* GitHub/API credentials if required
* Other profile integrations
* Environment variables
* Storage configuration
* LaTeX/PDF dependencies
* Deployment configuration
* Required redirects
* Required domains
* Any manual setup steps

Make this document actionable.

---

# 46. BUILD_PROMPT.md

Create:

`BUILD_PROMPT.md`

Store the complete master product specification there.

It should contain:

* Context
* Requirements
* Constraints
* Architecture expectations
* Feature behavior
* UI/UX requirements
* Security requirements
* Testing requirements
* Success criteria

Keep it synchronized with the actual project requirements.

---

# 47. TESTING

Do not consider the project complete just because the UI renders.

Test:

### Authentication

* Signup
* Login
* Google OAuth
* Logout
* Password reset
* Protected routes

### Resume

* Create
* Edit
* Delete
* Save
* Restore
* Duplicate
* Export

### AI

* Chat
* Resume generation
* JD analysis
* Resume optimization
* Score generation
* Suggestions
* Change tracking

### Files

* Upload
* Extraction
* Storage
* Download
* Access control

### Templates

* Apply
* Import
* Compile
* Preview
* Export

### Responsive

* Desktop
* Tablet
* Mobile

### Failure scenarios

Test API failures, invalid files, broken URLs, missing credentials, AI errors, LaTeX compilation errors, network failures, and empty states.

Fix real issues rather than hiding them.

---

# 48. PERFORMANCE

The application should feel fast.

Use:

* Lazy loading where appropriate
* Efficient API calls
* Caching where useful
* Debouncing for editor/AI interactions
* Streaming AI responses where appropriate
* Optimized document rendering
* Efficient database queries

Do not sacrifice correctness for superficial speed.

---

# 49. DATA INTEGRITY

Maintain consistency between:

* Database
* Editor state
* Resume preview
* LaTeX source
* AI context
* Resume versions
* Content library
* Score engine

Do not allow one component to silently show stale data.

Autosave should be reliable.

---

# 50. AI ACTION TRANSPARENCY

Whenever AI makes meaningful changes, the user should be able to understand what happened.

Examples:

> Updated summary to better match backend role.

> Added relevant GitHub project.

> Removed unrelated coursework.

> Improved project bullet clarity.

Provide a way to inspect changes.

---

# 51. IMPORTANT PRODUCT PRINCIPLES

Follow these principles throughout the project:

### User control

The user owns the final resume.

### Truthfulness

Never independently fabricate information.

### Simplicity

Do not make normal actions unnecessarily complicated.

### Context awareness

Do not repeatedly ask for information already provided.

### Professionalism

The product must look trustworthy and production-ready.

### Accessibility

Important functionality must be easy to understand and use.

### Reliability

A feature is not complete until its entire flow works.

### Explainability

Important AI decisions should be understandable.

### Privacy

User data belongs to the user.

---

# 52. CONSTRAINTS — DO NOT DO THESE

Do NOT:

* Build only a frontend mockup
* Use fake buttons
* Use fake API responses in production paths
* Claim an integration works when it does not
* Hardcode user data
* Hardcode demo resume content into the real application
* Expose secrets
* Invent achievements
* Invent experience
* Invent certifications
* Add skills without user basis
* Artificially inflate ATS scores
* Keyword-stuff resumes
* Create unnecessary confirmation dialogs
* Overcomplicate the beginner experience
* Make the interface visually noisy
* Overuse animations
* Create empty resume sections
* Break existing versions when editing
* Lose user data
* Ignore mobile users
* Ignore accessibility
* Leave undocumented external connections
* Leave unfinished TODOs while claiming production readiness

If something cannot be implemented because an external dependency is missing, clearly document it rather than pretending it works.

---

# 53. DEVELOPMENT APPROACH

Build the application as a real production product, not as a prototype.

Before implementation:

1. Inspect the project structure.
2. Choose the appropriate architecture.
3. Decide which requirements should use Supabase.
4. Identify required external services.
5. Create a clear implementation plan.

Then implement systematically.

Do not stop after creating the first visible UI.

Complete the complete vertical flows.

---

# 54. DEFINITION OF DONE

A feature is NOT considered complete if:

* Only its UI exists
* Its backend is missing
* Its database integration is missing
* Its loading/error state is missing
* It only works with hardcoded data
* It breaks on mobile
* It has no validation
* It has no meaningful error handling
* It is not documented

A feature is complete only when the entire user flow works.

---

# 55. FINAL SUCCESS CRITERIA

The website should be considered production-ready only when a real user can:

1. Create an account.
2. Login through email/password.
3. Login through Google.
4. Open their dashboard.
5. Create a resume.
6. Upload/import a previous resume.
7. Add personal/profile information.
8. Connect supported profiles.
9. Provide a JD through supported methods.
10. Have the AI understand the information.
11. Chat with the main AI resume copilot.
12. Ask the AI to create the resume.
13. Receive a professional ATS-friendly resume.
14. View it live.
15. Edit it manually.
16. Edit it through AI.
17. See AI changes.
18. Accept/reject changes.
19. Change templates.
20. Import supported custom templates.
21. View/edit LaTeX.
22. Compile/render LaTeX.
23. Generate PDF.
24. Validate links.
25. Run resume health checks.
26. Analyze the JD.
27. Receive a meaningful resume score.
28. Receive actionable score improvements.
29. Improve the resume and recalculate the score.
30. Maintain multiple resume versions.
31. Compare versions.
32. Restore versions.
33. Use the content library.
34. Use the floating assistant.
35. Use the application/job history.
36. Use the product comfortably on mobile.
37. Export the final resume.
38. Access their data securely.
39. Delete their data.
40. Recover from common errors without losing work.

All major frontend/backend/database/AI/integration flows must work together.

---

# 56. QUALITY BAR

The final result should feel like a product that could realistically compete with established resume-building platforms.

It should NOT feel like:

* A college project
* A generic CRUD dashboard
* A simple AI wrapper
* A template website
* A frontend-only demo
* An unfinished prototype

The final product should feel:

**Professional + Fast + Trustworthy + Intelligent + Customizable + ATS-focused + Developer-friendly**

The most important principle is:

> **Build a complete working product, not a collection of screens.**

---

# 57. IMPLEMENTATION INSTRUCTION

Use the existing Antigravity environment and available tools effectively.

Prefer MERN-compatible architecture where practical, while using Supabase for the capabilities where it is the better fit.

Do not force a technology merely because it was mentioned.

Choose technically appropriate tools when necessary, and document those choices.

Before declaring completion:

* Run the application.
* Test all major flows.
* Fix errors.
* Verify database integration.
* Verify authentication.
* Verify AI integration.
* Verify file handling.
* Verify resume rendering.
* Verify LaTeX compilation.
* Verify PDF generation.
* Verify scoring.
* Verify responsive behavior.
* Verify security boundaries.
* Verify documentation.
* Verify that README.md, ANTIGRAVITY_SETUP.md, and BUILD_PROMPT.md match the actual project.

If manual configuration is required, clearly tell the developer exactly what to connect/configure.

Do not claim the project is production-ready until the actual implementation satisfies the above requirements.
