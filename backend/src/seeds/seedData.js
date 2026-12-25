const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Blog = require('../models/Blog');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const Newsletter = require('../models/Newsletter');
const slugify = require('../utilities/slugify');
const calculateReadingTime = require('../utilities/readingTime');

const SAMPLE_USERS = [
  {
    name: 'Elena Vance',
    username: 'admin_elena',
    email: 'admin@quillio.blog',
    role: 'admin',
    bio: 'Managing Editor at Quillio. Curating thoughtful essays on design, culture, and independent publishing.',
    profilePicture: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    isDemo: true,
  },
  {
    name: 'Clara Bennett',
    username: 'clarabennett',
    email: 'clara@quillio.blog',
    role: 'user',
    bio: 'Slow-travel writer, film photographer, and chronicler of quiet morning routines across Europe and Japan.',
    profilePicture: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    isDemo: true,
  },
  {
    name: 'Arjun Mehta',
    username: 'arjunmehta',
    email: 'arjun@quillio.blog',
    role: 'user',
    bio: 'Software engineer writing clearly about distributed systems, modern JavaScript, and calm product design.',
    profilePicture: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    isDemo: true,
  },
  {
    name: 'Sora Takahashi',
    username: 'soratakahashi',
    email: 'sora@quillio.blog',
    role: 'user',
    bio: 'Documentary photographer and educator exploring light, architecture, and the art of paying attention.',
    profilePicture: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80',
    isDemo: true,
  },
  {
    name: 'Daniel Okafor',
    username: 'danielokafor',
    email: 'daniel@quillio.blog',
    role: 'user',
    bio: 'Cognitive science researcher and personal essayist focused on lifelong learning and meaningful work.',
    profilePicture: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    isDemo: true,
  },
];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

const SAMPLE_BLOGS = [
  {
    title: 'The Quiet Return of Slow Software',
    subtitle: 'Why a new generation of independent tools is trading noisy feeds for calm, durable craft.',
    excerpt: 'After a decade of notifications and infinite scroll, designers and engineers are rediscovering software built to respect human attention.',
    category: 'Technology',
    tags: ['design', 'minimalism', 'software', 'focus'],
    authorEmail: 'arjun@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1600&q=85',
    views: 2840,
    isFeatured: true,
    daysAgo: 2,
    content: `Every era of computing eventually reacts against the excesses of the one before it. For the past ten years, the dominant promise of consumer software was **engagement**: keep the user tapping, scrolling, and returning at every spare moment.

Today, something quieter is taking root.

Across writing apps, note-taking tools, and independent publishing platforms, builders are asking a different question: *What if our software felt more like a well-lit library and less like a casino?*

## The Architecture of Calm

Slow software isn't about rejecting modern technology or abandoning speed. In fact, calm tools are often obsessively fast—they just refuse to interrupt you once you open them.

Three traits separate durable tools from noisy ones:

1. **Predictable hierarchy.** Navigation stays still. Buttons look like buttons.
2. **Respect for reading.** Generous margins, balanced line lengths, and typography chosen for comfort rather than clicks.
3. **Clear endings.** Instead of trapping you in an endless stream, the interface tells you when you're caught up.

> "Attention is the raw material of every original thought we will ever have. Good software protects it rather than harvesting it."

## Why Writers Care Most

Nowhere is the shift clearer than in online publishing. Writers are tired of tailoring every paragraph to please an unpredictable algorithm. Readers are equally tired of closing five pop-ups before reaching the second sentence of an essay.

When a platform removes the clutter, writing regains its natural rhythm. Paragraphs breathe. Ideas have room to unfold. And strangers end up remembering what they read a week later.

### Building for the Next Decade

As developers just beginning our careers, it is tempting to chase the loudest trend. Yet the products people keep open all day—and recommend to their closest friends—are almost always built with restraint. Start with clarity, subtract the noise, and let the craft speak for itself.`,
  },
  {
    title: 'Three Mornings in Kyoto Without an Itinerary',
    subtitle: 'Wandering stone alleys, listening to cedar rain, and learning why the best routes are rarely mapped.',
    excerpt: 'When I tucked my phone into my coat pocket and followed the scent of roasted green tea, Kyoto revealed a softer city than any guidebook described.',
    category: 'Travel',
    tags: ['japan', 'kyoto', 'slow-travel', 'culture'],
    authorEmail: 'clara@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=85',
    views: 3420,
    isFeatured: true,
    daysAgo: 4,
    content: `Most travel advice turns rest into a spreadsheet. Wake at six, queue by seven, capture the exact photograph everyone else already has, and rush across town before noon.

On my third morning in Kyoto, I closed the spreadsheet.

## Following the Canal Path

At seven-thirty, the Philosopher's Path belongs mostly to dog walkers and sparrows. Late-autumn maple leaves gather in quiet eddies along the stone canal, turning the water the color of amber glass.

Without a checklist pulling me forward, I started noticing small things:

- The careful sweep of a bamboo broom outside a wooden machiya townhouse.
- Steam drifting from a bakery window tucked beside a bicycle rack.
- Hand-lettered menus hung in cotton curtains that swayed gently in the breeze.

> "To really visit a place, you have to give yourself permission to miss the famous parts."

## A Table for One in Higashiyama

By nine o'clock, light rain began tapping against the awnings. I ducked into a six-seat coffee counter painted warm cream inside. The owner didn't speak much English, and I spoke far less Japanese, yet the ritual of pour-over coffee needs no translation.

He warmed the ceramic cup before pouring, placed a folded linen napkin beside the saucer, and turned back to a small transistor radio playing quiet jazz. For forty minutes, nothing urgent happened. It was easily the highlight of my month.

### What to Bring Next Time

Pack comfortable shoes, a paper notebook, and half as many plans as you think you need. Cities remember the unhurried travelers best.`,
  },
  {
    title: 'Designing a Morning Ritual That Survives Busy Weeks',
    subtitle: 'Forget rigid five-a.m. checklists—here is a fifteen-minute rhythm built for real life.',
    excerpt: 'Consistency rarely comes from heroic discipline. A flexible morning sequence anchors your focus even when your schedule falls apart.',
    category: 'Lifestyle',
    tags: ['habits', 'mindfulness', 'routines', 'wellbeing'],
    authorEmail: 'clara@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=85',
    views: 1960,
    isFeatured: false,
    daysAgo: 6,
    content: `Internet productivity culture loves an extreme morning routine: ice baths, sixty-minute workouts, journaling three full pages, and answering zero emails before sunrise.

Then Tuesday arrives. You slept poorly, there's an early lecture or stand-up, and suddenly the whole routine collapses until next Monday.

## The Minimum Viable Morning

A durable ritual shrinks gracefully. Instead of an all-or-nothing ninety-minute ceremony, try designing a **fifteen-minute core** that fits inside even your most chaotic days:

1. **Water and daylight** (2 minutes) — Open the curtains before opening your inbox.
2. **Three quiet breaths or a short stretch** (3 minutes) — Release the stiffness of sleep.
3. **One line on paper** (2 minutes) — Write down the single thing that would make today feel complete.
4. **Slow first cup** (8 minutes) — Coffee, tea, or matcha without scrolling through someone else's opinions.

> "A small ritual kept on a hard day builds more self-trust than a grand routine kept only on Sundays."

## Leave Room to Adapt

If Saturday gives you an extra hour, enjoy a long walk or read two chapters of a novel. If Wednesday gives you ten minutes, keep the core and move on without guilt. Peace of mind starts with removing unnecessary friction.`,
  },
  {
    title: 'Understanding REST APIs Like a Conversation',
    subtitle: 'A clear, jargon-free guide for new developers building their very first full-stack application.',
    excerpt: 'Endpoints, HTTP methods, and status codes click instantly once you picture your frontend and backend as a polite exchange between a diner and a kitchen.',
    category: 'Programming',
    tags: ['backend', 'nodejs', 'rest-api', 'beginners'],
    authorEmail: 'arjun@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1600&q=85',
    views: 2510,
    isFeatured: true,
    daysAgo: 8,
    content: `When you build your first full-stack app, the hardest part isn't writing JavaScript—it's picturing how the pieces talk to each other.

Think of a **REST API** as a restaurant counter. Your React frontend sits at the table (the client). MongoDB keeps the ingredients in the pantry (the database). Your Express server stands between them taking orders, checking permissions, and bringing back nicely plated JSON responses.

## The Four Verbs You Use Every Day

- \`GET\` — Read data without changing anything (*"Show me the latest stories"*).
- \`POST\` — Create something new (*"Publish this draft"*).
- \`PUT\` / \`PATCH\` — Update an existing record (*"Edit my bio"*).
- \`DELETE\` — Remove a record (*"Delete this comment"*).

\`\`\`javascript
// Example Express endpoint fetching published stories
router.get('/blogs', async (req, res) => {
  const blogs = await Blog.find({ status: 'published' })
    .populate('author', 'name username profilePicture')
    .sort({ createdAt: -1 });

  res.json({ success: true, blogs });
});
\`\`\`

## Status Codes Tell the Story

Instead of returning vague text, HTTP status codes let your frontend react immediately:

- **200 / 201** — Everything worked (or a new item was created).
- **400** — The client sent invalid input (like a missing title).
- **401** — Please sign in first.
- **403** — You're signed in, but you don't own this resource.
- **404** — Nothing lives at that URL.

> "Clean APIs feel boring in the best possible way: predictable names, honest errors, and zero surprises."

Once you master this rhythm, connecting authentication, dashboards, likes, and comments becomes a repeatable craft rather than guesswork.`,
  },
  {
    title: 'Chasing Golden Hour in Ordinary Neighborhoods',
    subtitle: 'Why memorable photographs are waiting two blocks from home, not just on dramatic coastlines.',
    excerpt: 'Light transforms familiar concrete, crosswalks, and kitchen tables into quiet stories—if you slow down during the last forty minutes before sunset.',
    category: 'Photography',
    tags: ['photography', 'light', 'composition', 'storytelling'],
    authorEmail: 'sora@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1600&q=85',
    views: 1740,
    isFeatured: false,
    daysAgo: 10,
    content: `Beginner photographers often blame their gear or their hometown. *"If only I lived in Iceland or owned a full-frame camera,"* they think, *"then my photos would feel cinematic."*

In practice, light does far more work than geography.

## The Last Forty Minutes

Between late afternoon and dusk, sunlight travels diagonally through the atmosphere. Shadows lengthen across brick walls. Windows turn to warm gold. Even an unremarkable laundromat or bus shelter suddenly gains depth and emotion.

Try this simple weekend exercise:

- Pick **one single block** near your home.
- Leave every lens at home except a single prime (or your phone's standard lens).
- Shoot **only shadows and reflections** for thirty minutes.

> "A camera is less a machine for capturing perfection and more a reason to pay closer attention."

## Look Behind You

When the sun sits low, amateurs point straight into the glow. Experienced photographers frequently turn around—the warm light spilling *onto* buildings, trees, and faces creates richer color and softer skin tones without blowing out the sky.

Your neighborhood already holds a portfolio. You just need to walk it at 5:15 p.m.`,
  },
  {
    title: 'The Notebook That Changed How I Think',
    subtitle: 'How keeping an unpolished paper journal turned vague anxiety into finishable projects.',
    excerpt: 'Digital notes are built for storage. A battered pocket notebook is built for discovery—where half-formed ideas can bump into each other.',
    category: 'Personal Stories',
    tags: ['writing', 'creativity', 'reflection', 'journaling'],
    authorEmail: 'daniel@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1600&q=85',
    views: 1620,
    isFeatured: false,
    daysAgo: 13,
    content: `Two years ago, my laptop contained four hundred neat folders of articles I meant to read, project outlines I never opened twice, and polished templates for a life far more organized than the one I was actually living.

Then a friend handed me a plain lined notebook with a soft cardboard cover.

*"Write messy,"* she told me. *"Nobody is grading this."*

## Friction Can Be a Gift

Typing is fast enough to outrun your own judgment. Handwriting slows you down to the speed of honest reflection. You cannot hit delete as effortlessly, so you learn to finish awkward sentences until a truer one emerges right below them.

Every week I flip back through the last ten pages and look for patterns:

- Which complaint showed up three times in a row?
- Which small moment made me feel genuinely energized?
- What idea keeps tapping me on the shoulder?

> "We don't always write because we already know what we think. We write to find out."

Half of the essays I've published began as three crooked lines scribbled in a café margin while waiting for toast. Start with cheap paper and honest ink—your future self will thank you.`,
  },
  {
    title: 'How to Learn Hard Skills Without Burning Out',
    subtitle: 'Practical cognitive science for students, career-switchers, and curious self-learners.',
    excerpt: 'Re-reading highlights feels productive, yet active recall and gentle spacing cut study time in half while doubling what you remember.',
    category: 'Education',
    tags: ['learning', 'study-tips', 'science', 'career'],
    authorEmail: 'daniel@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1600&q=85',
    views: 2180,
    isFeatured: false,
    daysAgo: 15,
    content: `If you've ever spent four hours highlighting a textbook only to freeze during a real project the next morning, you experienced the **fluency illusion**. Recognizing words on a page feels effortless—so our brains mistake familiarity for mastery.

## Three Methods Backed by Research

1. **Retrieval practice.** Close the documentation and try explaining the concept aloud—or rebuild a tiny snippet from memory. Struggle strengthens the neural pathway.
2. **Spaced repetition.** Three focused forty-minute sessions across a week dramatically outperform one frantic two-hour cram session.
3. **Build tiny, real artifacts.** Want to understand authentication? Ship a login form. Want to learn photography? Publish a ten-frame photo essay.

> "Confusion isn't proof that you're failing; it's the exact sensation of a new mental model taking shape."

## Protect Your Rest

Memory consolidation literally happens during sleep. Pulling all-nighters before an interview or exam is like saving a document without closing the lid properly. Respect your energy, practice deliberately, and let curiosity pull you forward.`,
  },
  {
    title: 'Typography Is the Voice of Your Interface',
    subtitle: 'Why pairing an editorial serif with a crisp sans-serif elevates digital reading immediately.',
    excerpt: 'Before a reader decodes a single sentence, letterforms already signal whether a space feels rushed, corporate, warm, or trustworthy.',
    category: 'Technology',
    tags: ['typography', 'ui-design', 'editorial', 'css'],
    authorEmail: 'admin@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1600&q=85',
    views: 1890,
    isFeatured: false,
    daysAgo: 18,
    content: `Most beginners reach for drop shadows and bright gradients when they want a website to look *modern*. Yet if you inspect the world's most memorable publications, the magic almost always comes from **proportion, whitespace, and typography**.

## The Classic Pairing

Pairing a high-contrast editorial serif (like *Playfair Display*) for headlines with a neutral geometric sans-serif (like *Inter*) for buttons, navigation, and metadata creates instant visual clarity:

- **Headlines carry emotion and craft.**
- **Interface text stays effortless and invisible.**
- **Generous line height (1.65–1.8)** lets eyes sweep cleanly from line to line.

> "Good typography is like a considerate host: you rarely notice it explicitly, yet you instantly feel comfortable staying."

### Practical Rules You Can Use Today

Keep article reading columns between **60 and 72 characters wide**, avoid pure black text on pure white backgrounds when aiming for warmth, and let spacing do the work borders used to do.`,
  },
  {
    title: 'Building Reusable React Components Without Over-Engineering',
    subtitle: 'Knowing when to extract a component—and when a simple file is actually cleaner.',
    excerpt: 'Clean architecture grows organically. Learn practical rules of thumb to keep your React frontend readable, flexible, and joy to maintain.',
    category: 'Programming',
    tags: ['react', 'frontend', 'clean-code', 'javascript'],
    authorEmail: 'arjun@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1600&q=85',
    views: 2040,
    isFeatured: false,
    daysAgo: 21,
    content: `Every React developer hits the same fork in the road: either a single 900-line component that does everything, or thirty tiny wrapper files that force you to jump between tabs just to change a margin.

The sweet spot lives comfortably in the middle.

## The Rule of Two and One Responsibility

Extract a component when:

- **You use the same visual pattern twice or more** (like a \`BlogCard\` or \`CategoryPill\`).
- **A section holds its own state and logic** (like a \`CommentSection\` or \`ShareMenu\`).
- **A layout wraps multiple pages consistently** (like \`MainLayout\` and \`DashboardLayout\`).

Keep props small and descriptive. When a component needs twelve boolean flags to render correctly, split it into explicit variants instead—for example \`variant="featured"\` or \`variant="compact"\`.

> "Write code for the teammate—often your future self—who will read this file six months from now with a mug of coffee."

Simple, predictable structure beats clever abstractions every time.`,
  },
  {
    title: 'A Letter to Myself Before Shipping My First Project',
    subtitle: 'Notes on imposter syndrome, messy first drafts, and putting imperfect work into the world.',
    excerpt: 'No real product launches spotless. What separates builders from perpetual dreamers is the courage to hit publish while learning in public.',
    category: 'Personal Stories',
    tags: ['internship', 'growth', 'mindset', 'builders'],
    authorEmail: 'sora@quillio.blog',
    coverImage: 'https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?auto=format&fit=crop&w=1600&q=85',
    views: 2350,
    isFeatured: false,
    daysAgo: 25,
    content: `Before launching my very first web application, I spent three extra weeks renaming folders, tweaking border radii by half a pixel, and convincing myself it wasn't quite ready for anyone else to see.

The truth? I wasn't protecting quality. I was hiding from feedback.

## Learning Happens in Daylight

The moment you share something real—an essay, a design, or a full-stack internship project—you unlock lessons no tutorial can teach:

- Real users click buttons in orders you never imagined.
- Small edge cases reveal how state actually flows.
- Every bug you fix turns a fragile concept into lasting intuition.

> "Your first published piece isn't supposed to be your masterpiece. It's supposed to be the doorway to your tenth."

Celebrate shipping cleanly, document what you learned in plain language, and stay endlessly curious about what comes next.`,
  },
];

const SAMPLE_COMMENTS = [
  {
    blogIndex: 0,
    authorEmail: 'clara@quillio.blog',
    content: 'This captures exactly why I fell back in love with long-form reading. Software with generous whitespace just feels kinder.',
  },
  {
    blogIndex: 0,
    authorEmail: 'daniel@quillio.blog',
    content: 'Clear endings are so underrated. Knowing when you are caught up instead of scrolling forever changes everything.',
  },
  {
    blogIndex: 1,
    authorEmail: 'sora@quillio.blog',
    content: 'The six-seat coffee counter in Higashiyama sounds unforgettable. Traveling without a spreadsheet is the best advice.',
  },
  {
    blogIndex: 3,
    authorEmail: 'clara@quillio.blog',
    content: 'As someone learning full-stack development this semester, the restaurant counter analogy finally made REST click!',
  },
  {
    blogIndex: 3,
    authorEmail: 'admin@quillio.blog',
    content: 'Clear HTTP status codes save hours of debugging. Bookmarking this for new contributors.',
  },
  {
    blogIndex: 9,
    authorEmail: 'arjun@quillio.blog',
    content: 'Needed this reminder before pushing my own side project live. Shipping beats endless tweaking.',
  },
];

async function seedIfEmpty() {
  const existingBlogs = await Blog.countDocuments();
  if (existingBlogs > 0) {
    return false;
  }

  const adminPassword = (process.env.SEED_ADMIN_PASSWORD || '').trim();
  const writerPassword = (process.env.SEED_WRITER_PASSWORD || '').trim();

  if (adminPassword.length < 6 || writerPassword.length < 6) {
    console.warn(
      '[SEED] Skipping sample seed: set SEED_ADMIN_PASSWORD and SEED_WRITER_PASSWORD (6+ chars each) ' +
      'in backend/.env to seed demo accounts without insecure default passwords.'
    );
    return false;
  }

  console.log('[SEED] Database is empty — seeding Quillio sample editorial content...');

  const usersByEmail = new Map();
  for (const data of SAMPLE_USERS) {
    let user = await User.findOne({ email: data.email });
    if (!user) {
      const password = data.role === 'admin' ? adminPassword : writerPassword;
      user = await User.create({ ...data, password });
    }
    usersByEmail.set(data.email, user);
  }

  const allUserIds = [...usersByEmail.values()].map((u) => u._id);
  const createdBlogs = [];

  for (let i = 0; i < SAMPLE_BLOGS.length; i += 1) {
    const item = SAMPLE_BLOGS[i];
    const author = usersByEmail.get(item.authorEmail);
    const createdAt = daysAgo(item.daysAgo);
    // Assign varied realistic likes from sample accounts (no duplicates)
    const likeCount = Math.min(allUserIds.length, (i % 4) + 2);
    const likes = allUserIds.slice(0, likeCount);

    const blog = await Blog.create({
      title: item.title,
      subtitle: item.subtitle,
      slug: slugify(item.title),
      excerpt: item.excerpt,
      content: item.content,
      coverImage: item.coverImage,
      author: author._id,
      category: item.category,
      tags: item.tags,
      status: 'published',
      likes,
      views: item.views,
      readingTime: calculateReadingTime(item.content),
      isFeatured: item.isFeatured,
      isSample: true,
      publishedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
    });
    createdBlogs.push(blog);
  }

  // Add one private draft for Clara so Dashboard > Drafts looks authentic
  const clara = usersByEmail.get('clara@quillio.blog');
  await Blog.create({
    title: 'Notes From a Rainy Train Ride Across Lisbon',
    subtitle: 'Rough observations and half-finished paragraphs waiting for a quiet Sunday edit.',
    slug: slugify('Notes From a Rainy Train Ride Across Lisbon'),
    excerpt: 'An unfinished draft capturing the sound of tram bells, tiled doorways, and warm pastel de nata.',
    content: `This is still a rough outline—my favorite kind of draft.\n\n## Opening Scene\n\nMorning fog curled over the Tagus river while the station cafe filled with the clatter of tiny porcelain espresso cups.\n\n- Capture the light along Alfama steps\n- Add notes on the secondhand bookstore near Chiado\n- Refine closing reflection before publishing`,
    coverImage: 'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1600&q=80',
    author: clara._id,
    category: 'Travel',
    tags: ['lisbon', 'draft', 'travel'],
    status: 'draft',
    likes: [],
    views: 0,
    readingTime: 1,
    isFeatured: false,
    isSample: true,
  });

  for (const c of SAMPLE_COMMENTS) {
    const blog = createdBlogs[c.blogIndex];
    const author = usersByEmail.get(c.authorEmail);
    if (blog && author) {
      await Comment.create({ blog: blog._id, author: author._id, content: c.content });
    }
  }

  await Newsletter.insertMany(
    [{ email: 'reader@quillio.blog' }, { email: 'editor.digest@quillio.blog' }],
    { ordered: false }
  ).catch(() => {});

  // Add one sample open report so Admin Moderation queue demonstrates the UI clearly
  await Report.create({
    targetType: 'comment',
    blog: createdBlogs[1]._id,
    reporter: clara._id,
    reason: 'Other',
    details: 'Sample moderation ticket created during seed for testing the Admin Dashboard workflow.',
    status: 'open',
  });

  console.log(`[SEED] Seeded ${SAMPLE_USERS.length} users, ${createdBlogs.length + 1} articles, and ${SAMPLE_COMMENTS.length} comments.`);
  return true;
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedIfEmpty();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[SEED ERROR]', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedIfEmpty };
