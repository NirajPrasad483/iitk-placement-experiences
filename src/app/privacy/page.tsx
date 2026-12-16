import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata = { title: "Privacy policy · IITK Placement Experiences" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Privacy policy</h1>
        <ThemeToggle />
      </div>
      <p className="mt-2 text-sm text-slate-500">Last updated: 8 December 2026</p>

      <div className="mt-6 space-y-5 text-sm leading-6 text-slate-700">
        <section>
          <h2 className="font-semibold text-slate-900">What this site is</h2>
          <p>
            IITK Placement Experiences is a members-only website where IIT Kanpur students share and read
            placement and internship interview experiences. Only people whose email an admin has added can sign in.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900">What we collect</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>From Google sign-in: your email address and name. We do not get your password.</li>
            <li>What you choose to post: your branch, batch, companies, interview rounds, questions and tips.</li>
            <li>When you last signed in, and any reports you make about a post.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900">How it is used</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your email is used only to check that you are on the members list.</li>
            <li>Your posts are shown to other signed-in members. If you post anonymously, only admins can see your name.</li>
            <li>We do not sell your data, show ads, or share it with anyone outside the site.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900">Where it is stored</h2>
          <p>
            Data is stored with Supabase (database and login) and the site is hosted on Vercel. The site is not
            listed on search engines.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900">Your choices</h2>
          <p>
            You can edit or delete your own post at any time from &quot;My posts&quot;. To have your account or any
            data removed, contact the admin below.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900">Contact</h2>
          <p>
            Admin: <a className="text-indigo-600 underline" href="mailto:nirajkp24@iitk.ac.in">nirajkp24@iitk.ac.in</a>
          </p>
        </section>
      </div>

      <p className="mt-10 text-sm">
        <Link href="/" className="text-indigo-600 underline">Back to the site</Link>
      </p>
    </main>
  );
}
