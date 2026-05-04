
LAARISH
EXPERIENTIAL TOYS
  Website Development Brief & Scope Document  

Version 1.0  |  April 2026  |  Confidential
Prepared by: Maaz Ahmed, COO  |  Abdulkhadeer Shirhatti, Founder & CTO
laarish.com  |  Bengaluru, Karnataka, India

Purpose of This Document
This document is the complete, authoritative brief for the design, development, and launch of laarish.com. It is intended to be handed directly to a developer, agency, or freelancer for quoting and building the website. It contains brand foundations, site architecture, page-by-page content direction, design specifications, technical requirements, and hosting guidance.
 
1. Company Overview

1.1 Who We Are
Laarish Experiential Toys LLP is an experiential learning company founded and headquartered in Bengaluru, Karnataka, India. We design toys, kits, and learning ecosystems that help children discover who they can become through hands-on play, story-driven episodes, and real-world skill building.
Laarish was born from a shared frustration: schools teach knowledge but not skills. Inspired by the Japanese concept of Ikigai, we build products and programs that restore childhood as an active, creative, and morally grounded process.

1.2 Mission, Vision & Philosophy
Mission	Create a lifelong ecosystem of products, mentorship, and community to help children pursue what they love.
Vision	Raise inventors, creators, and responsible citizens who imagine and build better futures.
Core Belief	Physical-first, digitally-enhanced. We are NOT a screen-time product. We are a practice, tools, rituals, and relationships.

1.3 The Founding Team
Founder	Role	Background
Abdulkhadeer Shirhatti	Founder & CTO	11+ years, Diploma in Mechatronics & Robotics, 9 active ventures
Maaz Ahmed	COO	Brand, operations, product strategy lead

 
2. Product Ecosystem & Stage Hierarchy

Laarish follows a five-stage developmental hierarchy. This hierarchy is central to the website identity. Every stage has a distinct name, age band, colour accent, product, and emotional promise. The website must reflect this progression visually and structurally.

Stage	Name	Age	Products	Lead Colours
1	Toddlers	0–4 yrs	Keekoo sensory boards, activity kits	Yellow + Orange + Green
2	Dream Makers	4–8 yrs	Lattice Kit, building sets	Teal + Yellow + Purple
3	Mini Makers	8–12 yrs	I Am Architect, I Am Agriculturist, I Am ElectroTechnician	Teal + Yellow + Purple
4	Inventors	12–16 yrs	Advanced maker kits, maker tools, deep projects	Navy + Teal + Green
5	Legends	16+ yrs	Mentorship, community, leadership programs	Navy + Teal + Warm Cream

The website should visualise this hierarchy as a journey — not as separate audience pages. A visitor should feel the progression from Toddlers to Legends as a single, continuous story of a child growing up with Laarish.

2.2 Three Core Programs (Website Pillars)
Beyond the product stages, the website must prominently feature these three programs as distinct sections or cards:

Vision Discovery
AI-guided journeys where children explore real professions through story-episodes and hands-on kits. A companion app ties the physical to the narrative.	Experiential Kits
Screen-free, eco-friendly kits across 5 developmental stages. From Keekoo sensory boards for toddlers to advanced maker tools for teens.	Super Teacher Program
A teacher-enablement journey that transforms any syllabus topic into a hands-on, story-driven classroom experience. Waitlist-based launch.

 
3. Brand Identity — Design Specifications

All design decisions on the website must follow these specifications exactly. This is non-negotiable and should be reviewed by your developer and UI designer before any mockup is created.

3.1 Colour Palette
Colour	HEX Code	Role on Website	Psychology
Laarish Yellow	#FFD200	CTAs (buttons), highlights, logo background, stage accents	Happiness, optimism, creativity — must appear on every page
Deep Navy	#1A1433	All headings, body text, nav background, footer	Authority, reliability, trust — anchors parent confidence
Teal	#00C9A7	Secondary CTAs, section headers, Vision Discovery branding	Calm focus, educational identity, learning environment
Orange	#FF6B2B	Super Teacher Program, badges, energy moments	Excitement, stimulation, action — unboxing & play moments
Purple	#9B7FE8	Vision Discovery, aspirational content, 'who can I become?' sections	Imagination, wonder, aspiration — connects with children
Green	#5BC470	Eco messaging, Agriculturist kit, progress indicators	Growth, nature, sustainability — eco-conscious parents
Warm Cream	#FFF8E7	Default page background (instead of pure white)	Cozy, inviting — avoids clinical feel

3.2 Typography System
All three typefaces are available free on Google Fonts. The developer must load them from Google Fonts in the <head> of the site.

Typeface	Role	Weights to Load	Where to Use
Nunito	Headings & Titles	700, 800 (ExtraBold)	All H1, H2, hero text, nav logo, stage names, section titles
Poppins	Body & UI	400, 500, 600	All body copy, card descriptions, button labels, form fields, meta text
Playfair Display	Accent & Quotes	400 Italic only	Pull quotes, taglines, testimonials, brand story moments ONLY — never body

Type Scale for Web:
•	Hero text (H1): Nunito ExtraBold, 56–72px
•	Section title (H2): Nunito Bold, 36–48px
•	Sub-section (H3): Nunito Bold, 28–32px
•	Body copy: Poppins Regular, 16–18px, line-height 1.6
•	Button labels: Poppins SemiBold, 16px
•	Captions / meta: Poppins Regular, 13–14px
•	Pull quotes: Playfair Display Italic, 20–24px

3.3 Visual Design Language
•	Background: Default is Warm Cream (#FFF8E7), NOT pure white. Use white (#FFFFFF) only for cards.
•	Colours: Flat and solid — no gradients between palette colours. Gradients are not permitted.
•	Visual motif: Use the 'Infinity Loop' — a fluid, continuous loop symbol — as a recurring background or decorative device. It represents the never-ending learning journey.
•	Photography direction: Real Indian children building, creating, discovering. Warm natural lighting. Hands-on close-ups. No posed studio shots. No children staring at screens.
•	Icons: Flat, rounded-corner icons consistent with the rounded terminals of Nunito font. Colour from the brand palette.
•	Limit to 3 palette colours per section/card layout: one lead, one support, one accent.

 
4. Website Architecture & Sitemap

laarish.com is the brand home — not the shop. It tells the story, builds trust, and drives visitors to the right next action. Shopping, deep program flows, and the app are on subdomains.

4.1 Domain Structure
Domain	Purpose
laarish.com	Brand home — story, programs, trust-building, waitlist (THIS WEBSITE)
shop.laarish.com	E-commerce store — kit purchase (separate, future)
superteacher.laarish.com	Super Teacher Program deep flow (separate, future)
app.laarish.com	Vision Discovery app (future)

4.2 Primary Navigation Structure
The navigation must be clean, minimal, and sticky on scroll. Maximum 6 nav items + 2 persistent CTA buttons.

Nav Item	URL Path	Purpose
Home	/	Hero, programs overview, how it works, journey visual, waitlist prompt
Our Programs	/programs	Overview of Vision Discovery, Kits by Stage, Super Teacher — unified story
The Journey	/journey	Visual of the 5-stage hierarchy: Toddlers → Dream Makers → Mini Makers → Inventors → Legends
Super Teacher	/super-teacher	Program overview + waitlist signup (PRIMARY CONVERSION PAGE)
About Us	/about	Founding story, mission, vision, team
Contact	/contact	Form for parents, schools, investors + contact info

Persistent CTA Buttons in Nav Header (always visible):
•	Button 1: 'Explore Kits' → links to shop.laarish.com (Yellow background, Navy text)
•	Button 2: 'Join Super Teacher Waitlist' → links to /super-teacher#waitlist (Teal background, White text)

 
5. Page-by-Page Content & Design Brief

5.1 Home Page (/)
Goal: Love at first sight. Within 5 seconds, a visitor understands what Laarish is and feels something. The page drives two actions: explore kits, or join Super Teacher waitlist.

Section A — Hero (Above the Fold)
•	Layout: Full-width, Warm Cream background, large visual on right (image of child building a kit), copy on left.
•	Headline (Nunito ExtraBold, 64px, Navy): "Play that quietly builds their future."
•	Subheadline (Poppins Regular, 20px): "Laarish creates screen-free, profession-led kits and learning journeys that turn everyday play into real-world skills — at home and in classrooms."
•	Primary CTA: 'Explore Kits' (Yellow button, Navy text)
•	Secondary CTA: 'Join Super Teacher Waitlist' (Teal button, White text)
•	Design note: A subtle Infinity Loop motif in very light Teal in the background. No busy imagery — let the headline breathe.

Section B — The Problem (Why Laarish Exists)
•	Headline: "Children are curious. Most systems don't know what to do with that."
•	3 bold problem statements in a horizontal row of cards (Navy background, Yellow accent):
◦	Card 1: Screens everywhere, skills nowhere.
◦	Card 2: Schools teach what to know, not who to be.
◦	Card 3: Parents and teachers want tools, not more apps.

Section C — The Journey (Stage Hierarchy Visual)
•	Headline: "Every child has a path. Laarish walks it with them."
•	Visual: A horizontal progression bar (or flowing path illustration) showing the 5 stages:
◦	Stage 1 TODDLERS (Orange) → Stage 2 DREAM MAKERS (Yellow) → Stage 3 MINI MAKERS (Teal) → Stage 4 INVENTORS (Purple) → Stage 5 LEGENDS (Navy)
•	Each stage shows: Stage name, age band, 1 product example, lead colour.
•	On hover/tap, a brief description expands. On mobile, this becomes a horizontal scroll carousel.
•	Design note: This is the single most important section on the site. It must be visually striking. Reference how LEGO shows its age-band product lines. This is NOT a table — it must be a designed visual element.

Section D — Three Pillars (Program Cards)
•	Headline: "Three ways Laarish works."
•	3 cards in a row, each with a distinct programme colour, icon, title, 2-line description, and a CTA link:
◦	Card 1 — Vision Discovery (Teal background): AI-guided journeys. Children explore real professions with story-episodes and hands-on kits. → 'Learn More'
◦	Card 2 — Experiential Kits (Yellow/Navy background): Screen-free kits for every stage, from Keekoo sensory boards for toddlers to advanced maker tools for teens. → 'Explore Kits'
◦	Card 3 — Super Teacher Program (Orange background): A teacher journey that turns any syllabus topic into a hands-on classroom experience. Now taking waitlist signups. → 'Join Waitlist'

Section E — How It Works (3-Step Visual)
•	Step 1: Pick a kit for your child's stage (e.g., I Am Architect, I Am Agriculturist).
•	Step 2: Scan the QR inside the kit to unlock the Vision Discovery journey.
•	Step 3: Build, play, reflect — guided by story missions and a friendly AI mentor.
•	Design: Horizontal 3-step flow with numbered circles, short text, and simple illustrated icons.

Section F — Super Teacher Waitlist Banner
•	Full-width Navy background section with Yellow headline: "Are you a teacher who believes learning should feel like discovery?"
•	Subtext: "Super Teacher Program is launching soon. Join the waitlist and be among the first educators to transform your classroom."
•	CTA: 'Join the Waitlist' (large Yellow button)
•	Embed a simple email + name waitlist form directly here (or link to /super-teacher#waitlist).

Section G — Trust Signals
•	Short block: Eco-friendly materials. Physical-first design. Rooted in child development research. Based in Bengaluru, India.
•	Design note: No fake partner logos. No invented testimonials. Keep honest — real credibility comes from the story and the product.

5.2 Our Programs (/programs)
Goal: A unified page that presents Vision Discovery, Experiential Kits, and Super Teacher as one interconnected ecosystem — not three separate things.
•	Intro paragraph: 'Laarish is not a toy company. It is not an app. It is an ecosystem — where physical kits, digital journeys, and teacher programs work together to raise children who know what they can become.'
•	Section 1: Vision Discovery — What it is, how it works, QR-to-journey flow, privacy note.
•	Section 2: Experiential Kits by Stage — Use the same 5-stage visual from the Home page. Link each stage to shop.laarish.com.
•	Section 3: Super Teacher Program — Overview + CTA to join waitlist.

5.3 The Journey (/journey)
Goal: Show the full developmental arc visually. This is the 'why' page — the emotional story of a child growing up with Laarish.
•	Full-page visual timeline of the 5 stages: Toddlers → Dream Makers → Mini Makers → Inventors → Legends.
•	Each stage is a full-width section with: stage name, age, colour background (from the palette), product examples, what skills the child gains, and a quote or tagline.
•	Toddlers (Orange): 'Touch the world. Know it is yours.' — Sensory play, motor skills, colour recognition.
•	Dream Makers (Yellow): 'See it. Make it. Own it.' — Creative play, spatial thinking, early career curiosity.
•	Mini Makers (Teal): 'Be the architect. Be the farmer. Be the engineer.' — Profession kits, real-world skills, identity exploration.
•	Inventors (Purple): 'Build what doesn't exist yet.' — STEM depth, project-based learning, design thinking.
•	Legends (Navy/Gold): 'Lead. Mentor. Build the next generation.' — Community, mentorship, entrepreneurship.

5.4 Super Teacher Program (/super-teacher)
Goal: This is the highest-priority conversion page on the site right now. The goal is to collect waitlist signups from teachers, curriculum leads, and school decision-makers.

Section A — Hero
•	Headline: "What if every teacher could make learning feel like discovery?"
•	Subtext: A Super Teacher turns any syllabus topic into a hands-on, story-driven experience. They understand child psychology, design experiential lessons, and still prepare students for exams.
•	CTA: 'I want to be a Super Teacher — Join Waitlist' (large button, Orange background)

Section B — What Teachers Learn
•	Child psychology and curiosity-first teaching methods.
•	Experiential lesson design: Curiosity Hook → Hands-On Activity → Challenge Stage → Reflection → Exam Bridge.
•	How to use Laarish kits and AI insight tools in real classroom settings.
•	Alignment with NEP 2020 experiential and competency-based education mandates.

Section C — Why Schools Choose This
•	Better student engagement and retention.
•	Curriculum-linked kits that are classroom-ready.
•	Institutional credibility — demonstrated alignment with India's national education policy.

Section D — Waitlist Form (#waitlist)
•	Fields: Full Name, Email Address, Mobile Number, School/Institution Name, City, Role (Teacher / Curriculum Lead / Principal / Other), How did you hear about us?
•	Submit button: 'Reserve My Spot' (Orange background, White text)
•	Post-submission message: 'You're on the list. We will reach out before the program opens. Thank you for believing in better classrooms.'
•	Design note: This form must be embedded directly on the page — not a popup, not a redirect. Use a simple form tool (Google Forms embed, Typeform embed, or native HTML form with email backend).

5.5 About Us (/about)
•	Section 1 — Origin Story: 'Born from parents, designers, and educators frustrated that schools teach knowledge but not skills. Inspired by Ikigai — the Japanese philosophy of purpose — Laarish was built to make childhood about doing, not memorising.'
•	Section 2 — Mission & Vision (use the formatted quotes from Section 1.2 of this document).
•	Section 3 — The Founding Team: Abdulkhadeer Shirhatti (Founder & CTO) and Maaz Ahmed (COO). Short 2-line bio each. Professional photos if available.
•	Section 4 — Our Journey (Milestone Timeline): Incorporation → First kits designed → Pilot programs → Website launch. Use only confirmed, real milestones.
•	Section 5 — What We Are Building: A short paragraph on the full Laarish ecosystem — kits, Vision Discovery, Super Teacher, and the long-term community vision.

5.6 Contact (/contact)
•	Contact form fields: Name, Email, Phone, Who are you (Parent / Teacher / School / Investor / Other), Message.
•	Static info: Email — include official Laarish email. Location — No. 50, Third Floor, Gold Towers, Residency Road, Bengaluru, Karnataka, India.
•	Optional: WhatsApp community button for parents and teachers.
•	Design: Clean, minimal, Navy header, Warm Cream background, Yellow CTA submit button.

 
6. Technical Requirements

6.1 Technology Recommendations
Since you are hosting on Hostinger (cPanel), here are the recommended approaches from simplest to most powerful:

Option	Technology	Best For	Complexity
Option A	Pure HTML + CSS + JS	Fastest to build and host. Best for a developer building a custom site.	Low — just upload files to Hostinger via File Manager or FTP
Option B	WordPress (on Hostinger)	If you want to edit content yourself after launch without a developer.	Low setup, medium maintenance — install WP via Hostinger one-click
Option C	Next.js / React (hosted on Vercel, domain on Hostinger)	Modern, fast, SEO-friendly. Best for a tech-skilled developer.	Medium — point laarish.com domain DNS to Vercel

Recommendation: If you are hiring a developer, request Option A (pure HTML/CSS/JS) or Option C (Next.js). Both can be hosted on Hostinger. For self-management of content after launch, Option B (WordPress) is the most practical.

6.2 Hosting Setup on Hostinger
If using HTML/CSS/JS (Option A):
•	Upload your website files to the /public_html folder via Hostinger File Manager or FTP.
•	The main file must be named index.html.
•	Point your domain (laarish.com) to Hostinger nameservers in your domain registrar settings.
•	Enable SSL (HTTPS) — Hostinger provides free Let's Encrypt SSL. Enable it in Hostinger Dashboard > SSL.

If using WordPress (Option B):
•	In Hostinger dashboard, go to Websites > Add Website > WordPress.
•	Install WordPress with one click. Choose a premium theme (Astra or Blocksy — both free and fast).
•	Install Elementor (free page builder) to build pages visually.
•	For the waitlist form, install WPForms Lite (free) and connect to your email.

For subdomains (shop, superteacher, app):
•	Create subdomains in Hostinger Dashboard > Domains > Subdomains.
•	Point each subdomain to the appropriate folder or external service when ready.

6.3 Performance & SEO Requirements
•	Mobile-first design — most Indian parents and teachers will visit on mobile. Design starts at 375px width.
•	Page load time target: under 2 seconds on 4G. Compress all images (use WebP format). Lazy-load below-fold images.
•	Google Fonts: Load Nunito, Poppins, and Playfair Display from fonts.google.com. Use 'display=swap' to prevent layout shift.
•	SSL/HTTPS: Mandatory. Enable before launch.
•	Meta titles and descriptions for every page (see Section 6.4).
•	Sitemap.xml and robots.txt must be created and submitted to Google Search Console after launch.

6.4 SEO Meta Tags Per Page
Page	Title Tag	Meta Description
Home	Laarish — Experiential Learning Kits & Journeys for Children	Screen-free, profession-led kits and learning journeys that help children build real skills through play. For home and classrooms. India's experiential learning ecosystem.
Programs	Our Programs — Vision Discovery, Kits & Super Teacher | Laarish	Explore Laarish's three interconnected programs: Vision Discovery AI journeys, hands-on experiential kits, and the Super Teacher educator program.
Journey	The Laarish Journey — From Toddlers to Legends | Laarish	See how Laarish walks alongside your child from their first sensory play to career readiness — across five developmental stages.
Super Teacher	Super Teacher Program — Join the Waitlist | Laarish	A teacher-enablement program that turns any syllabus into hands-on, story-driven learning. Now taking waitlist signups for educators and schools.
About	About Laarish — Our Story, Mission & Team | Laarish	Learn about Laarish Experiential Toys — born from parents, designers, and educators who believe childhood should be about doing, not memorising.
Contact	Contact Laarish | Parents, Schools & Investors	Reach out to the Laarish team — whether you are a parent, teacher, school, or investor. Based in Bengaluru, India.

 
7. Waitlist & Forms Setup

The Super Teacher waitlist is the highest-priority feature on launch. It must work from Day 1.

7.1 Super Teacher Waitlist Form (Simplest Setup — Free)
Using Google Forms (recommended for fast launch):
•	Go to forms.google.com and create a new form with fields: Full Name, Email Address, Mobile, School Name, City, Role, How did you hear about us?
•	In form settings, set the confirmation message: 'You're on the list. We will reach out before the program opens. Thank you for believing in better classrooms.'
•	Set up email notifications to laarish's official email for every submission.
•	Embed the form on /super-teacher#waitlist using the Google Forms Embed code (Responses > Send > Embed HTML).

Alternative (more professional): Typeform (free tier)
•	Typeform.com — create a form, use the embed code. More visual, better mobile experience.

7.2 General Contact Form
•	Use the same approach — Google Forms or WPForms (if WordPress).
•	Minimum fields: Name, Email, Phone, Role, Message.
•	Ensure the form submission sends an email notification to the Laarish team immediately.

 
8. Tone of Voice & Copy Rules

Every word on the website must follow these rules. Share this section with your copywriter or developer who writes placeholder text.

8.1 Voice Principles
•	Warm, not corporate — We speak like a trusted friend who happens to be brilliant.
•	Clear, not dumbed down — We respect the intelligence of children AND parents.
•	Inspiring, not preachy — We show possibility, we do not lecture.
•	Confident, not arrogant — We know our craft, but we're always learning too.

8.2 Words We Use
Discover, build, explore, create, imagine, grow, play with purpose, hands-on, real-world, skill, curiosity, adventure, vision, journey, maker.

8.3 Words We Avoid
Lesson, test, homework, screen time, gamify, disrupt, synergy, leverage, pivot, revolutionary, revolutionary, innovative (overused).

8.4 Content Honesty Rule
•	Do NOT invent partner logos, school names, testimonials, or statistics.
•	Do NOT claim metrics or outcomes not verified from Laarish documents.
•	When in doubt, use the brand story and vision — they are compelling on their own.
•	Testimonials and partner logos can be added once real ones exist.

 
9. Brief for Developer / Agency (Quote Request)

Paste this section when requesting a quote from a developer, freelancer, or agency. It summarises what you need built.

Item	Details
Project	laarish.com — Brand website for Laarish Experiential Toys LLP
Pages	6 pages: Home, Programs, Journey, Super Teacher, About, Contact
Design provided?	No mockups provided — developer to design using this brief as the complete specification. Brand colours, fonts, and layout direction are fully defined.
Technology	HTML/CSS/JS preferred. WordPress acceptable. React/Next.js acceptable if developer is experienced.
Hosting	Hostinger (cPanel). Developer must deliver files ready to upload, or deploy and hand over credentials.
Responsive	Mobile-first. Must work perfectly on 375px (iPhone SE), 768px (tablet), 1280px+ (desktop).
Forms	Super Teacher waitlist form (email capture). General contact form. Google Forms embed acceptable.
SEO	Meta titles and descriptions per page (provided in Section 6.4). Sitemap.xml. Google Fonts. SSL.
Timeline	Target: 2–3 weeks from start to launch.
Deliverables	Full source code (HTML/CSS/JS or WordPress backup). Deployed live site. Credentials handed over.
IP	All code and assets are the property of Laarish Experiential Toys LLP on project completion and payment.

Questions to Ask Your Developer Before Hiring:
•	Can you show me 2–3 similar websites you have built?
•	Will you provide the full source code and all files at the end?
•	How will you handle the contact/waitlist form — what backend do you use?
•	Will the site be mobile-first and responsive?
•	What happens if there are bugs after launch — do you offer a support period?

 
10. Pre-Launch Checklist

Use this checklist before making the website live. Tick every item.

10.1 Design & Content
•	All 6 pages are complete and reviewed: Home, Programs, Journey, Super Teacher, About, Contact.
•	Brand colours (#FFD200, #1A1433, #00C9A7, #FF6B2B, #9B7FE8, #5BC470, #FFF8E7) are used correctly throughout.
•	Nunito, Poppins, and Playfair Display are loading correctly from Google Fonts.
•	No placeholder text (Lorem Ipsum) anywhere on the site.
•	No fake testimonials, partner logos, or invented statistics.
•	All images are compressed to WebP format and load quickly.
•	Logo appears correctly in the header in Navy or full-colour version.

10.2 Technical
•	SSL certificate is active (padlock icon in browser). URL shows https://).
•	Site loads under 3 seconds on mobile 4G (test at pagespeed.web.dev).
•	Site is fully responsive — tested on iPhone, Android, tablet, and desktop.
•	Super Teacher waitlist form is working — submit a test entry and confirm you receive the email.
•	Contact form is working — submit a test entry and confirm you receive the email.
•	All navigation links go to the correct pages.
•	'Explore Kits' button links to shop.laarish.com (or a placeholder page if shop is not live yet).
•	Favicon is set (small logo icon shown in browser tab).

10.3 SEO & Analytics
•	Meta title and description are set for every page (see Section 6.4).
•	Google Analytics or equivalent is installed and tracking traffic.
•	Google Search Console is set up — submit sitemap.xml.
•	Open Graph tags are set (so the link looks good when shared on WhatsApp and social media).



This document is the complete brief for laarish.com.
All design, development, content, and technical decisions should refer to this document first.
Laarish Experiential Toys LLP  |  laarish.com  |  Bengaluru, India  |  April 2026
