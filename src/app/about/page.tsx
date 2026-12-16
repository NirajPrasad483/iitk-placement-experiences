import Link from "next/link";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata = { title: "About & FAQ · IITK Placement Experiences" };

/* ================================================================
   EDIT THE TEXT HERE. Everything below the line just shows it.
   ================================================================ */

const ADMIN_EMAIL = "nirajkp24@iitk.ac.in";

const MADE_BY = { name: "Niraj Prasad", detail: "B.Tech CSE, Y24" };

const ABOUT = [
  "IITK Placement Experiences is a place where IIT Kanpur seniors share how their placement and internship interviews actually went: which companies, which roles, how many rounds, what was asked, and how they prepared.",
  "Every year juniors ask the same questions in DMs and WhatsApp groups, and the answers get lost. This site keeps them in one searchable place, so every batch can learn from the one before it.",
  "It is made by IITK students, for IITK students. It is free, has no ads, and is not linked to the SPO.",
];

const HOW_IT_WORKS = [
  { title: "Seniors share", text: "Fill one form (about 10 minutes) for your placement and/or your internship: your prep, and every company you interviewed with." },
  { title: "Juniors search", text: "Filter by company, role, branch, batch or result, or search for a question like \"LRU cache\"." },
  { title: "Admins keep it clean", text: "Only people added by the admins can sign in, and admins can hide or remove any post." },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "Who can use this website?",
    a: "Only people whose Google account an admin has added. It is not open to the public and does not show up on Google search.",
  },
  {
    q: "How do I get access?",
    a: `Send the Google account (Gmail) you want to log in with to the admins (${ADMIN_EMAIL}). Once added, open the site and click "Continue with Google" with that same account.`,
  },
  {
    q: "It says \"You don't have access\". What now?",
    a: "You probably signed in with a different Google account than the one you gave the admins. Sign out, then sign in with the right one. If it still fails, message the admins.",
  },
  {
    q: "Can I post anonymously?",
    a: "Yes. Choose \"Post anonymously\" in the form, and your post will show \"Anonymous\" instead of your name.",
  },
  {
    q: "What should I write?",
    a: "Add one interview block for each company you interviewed with, including ones where you were not selected. Those help juniors the most. Mention the role, each round, the questions you remember, and any tips or mistakes to avoid.",
  },
  {
    q: "Is there anything I should NOT share?",
    a: "Don't share anything the company asked you to keep confidential, or personal details of other people (like interviewer names). Questions and your own experience are fine.",
  },
  {
    q: "Can I save and finish later?",
    a: "Yes. Click \"Save draft\" at any step. Your draft is only visible to you until you click Publish.",
  },
  {
    q: "Can I edit or delete my post later?",
    a: "Yes, anytime. Go to \"My posts\" and click Edit or \"Delete this post\".",
  },
  {
    q: "My company is not in the list.",
    a: "Just type its name and add it. An admin will check the spelling and approve it, so that the same company doesn't appear twice under different names.",
  },
  {
    q: "I see a wrong or inappropriate post.",
    a: "Open the post and click \"Report\". The admins will review it.",
  },
  {
    q: "Can I share my internship experience too?",
    a: "Yes. You can write one placement post and one internship post. In the form, use the Placement / Internship switch at the top, or go to \"My posts\". On the Experiences page, use the type filter to see only placements or only internships.",
  },
  {
    q: "Is my data safe?",
    a: "Your email is only used to check that you are on the members list. We don't sell or share any data. Read the privacy policy for details.",
  },
  {
    q: "Does it cost anything?",
    a: "No. It is completely free.",
  },
];

/* ================================================================ */

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3">
          <Logo />
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900">
              Go to site →
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10">
        {/* About */}
        <p className="text-sm font-medium text-indigo-600">About</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Learn from your seniors&apos; interviews</h1>
        <div className="mt-4 max-w-3xl space-y-3 text-[15px] leading-7 text-slate-600">
          {ABOUT.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {/* How it works */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {HOW_IT_WORKS.map((s, i) => (
            <div key={s.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-sm font-semibold text-indigo-700">
                {i + 1}
              </span>
              <p className="mt-3 font-semibold text-slate-900">{s.title}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <h2 id="faq" className="mt-14 scroll-mt-24 text-2xl font-semibold tracking-tight text-slate-900">
          Frequently asked questions
        </h2>
        <div className="mt-5 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {FAQS.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-medium text-slate-900 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="inline-block shrink-0 text-lg leading-none text-slate-400 transition group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="px-5 pb-5 text-sm leading-6 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>

        {/* Made by */}
        <div className="mt-10 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-semibold text-on-accent">
            {MADE_BY.name[0]}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Made by</p>
            <p className="font-semibold text-slate-900">{MADE_BY.name}</p>
            <p className="text-sm text-slate-600">{MADE_BY.detail}</p>
          </div>
        </div>

        {/* Contact */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
          Have a question or found a bug? Email{" "}
          <a href={`mailto:${ADMIN_EMAIL}`} className="font-medium text-indigo-600 hover:underline">
            {ADMIN_EMAIL}
          </a>
          . See also the{" "}
          <Link href="/privacy" className="font-medium text-indigo-600 hover:underline">
            privacy policy
          </Link>
          .
        </div>
      </main>
    </div>
  );
}
