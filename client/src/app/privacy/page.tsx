import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What CourseNest stores, where, who sees it and how to have it deleted.",
};

const EMAIL = "privacy@coursenest.dev";
const GOOGLE_POLICY = "https://developers.google.com/terms/api-services-user-data-policy";

const h2 = "text-2xl sm:text-3xl pt-6";
const list = "list-disc pl-6 flex flex-col gap-2";
const a = "text-lms-purple-500 underline underline-offset-2 hover:text-lms-purple-600";

const Ext = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={a}>
    {children}
  </a>
);

const Contact = () => (
  <a href={`mailto:${EMAIL}`} className={a}>
    {EMAIL}
  </a>
);

export default function Privacy() {
  return (
    <main className="px-4 pt-24 pb-16">
      <article className="mx-auto max-w-3xl flex flex-col gap-4 text-lms-black-300 leading-relaxed break-words">
        <Link href="/" className="self-start text-sm text-lms-black-300 font-medium underline underline-offset-1">
          {"< Home"}
        </Link>
        <header>
          <h1 className="text-4xl sm:text-6xl">Privacy Policy</h1>
          <p className="pt-2 label-sm">Effective date: December 1, 2026</p>
        </header>
        <p>
          CourseNest is a learning management system for programming courses. This page explains what it
          stores about you, where, who can see it and how to have it deleted.
        </p>

        <h2 className={h2}>Who runs CourseNest</h2>
        <p>
          CourseNest is a portfolio project run by Mark Onopchenko as an individual, not a company. For any
          privacy question or request, email <Contact />. Say only which username it is about; you will be asked
          to confirm the request from your account&apos;s email address.
        </p>

        <h2 className={h2}>What CourseNest stores</h2>
        <ul className={list}>
          <li>
            <strong>Your account:</strong> username, email address, an optional &quot;about&quot; text and
            profile picture, and the date you signed up. With an email sign-up, your password is stored only
            as a bcrypt hash, never in readable form. With Google sign-in, your Google account id.
          </li>
          <li>
            <strong>What you do in courses:</strong> the courses you create or join, course content
            (modules, announcements, assignments, quizzes, coding exercises and uploaded files), your
            submissions and their files, grades and feedback, quiz attempts and the shared course notes.
          </li>
          <li>
            <strong>Your session:</strong> while you are signed in, a session record with your user id and
            username, which expires after one day.
          </li>
        </ul>
        <p>
          Code you run in a coding exercise is sent to a code runner on the same server, executed and
          discarded; only the output is shown to you. CourseNest has no ads, never sells or shares your
          data, and uses no third-party analytics or tracking.
        </p>

        <h2 className={h2}>Who can see it</h2>
        <p>
          Other members of a course see your username. The
          instructor and TAs of a course you are in also see your email address, your submissions and your
          grades. A published public course&apos;s details,
          including its instructor&apos;s username, are visible to everyone, signed in
          or not.
        </p>

        <h2 className={h2}>Where it is stored</h2>
        <ul className={list}>
          <li>
            The database, including uploaded files, is hosted on MongoDB Atlas. Nightly backups of it are
            kept on the CourseNest server for 7 days.
          </li>
          <li>
            The CourseNest server runs on AWS Lightsail in the United States. Profile pictures are stored as
            files on it. Its web server keeps a short, automatically rotated access log (IP address, time,
            address requested and browser) for running and securing the service.
          </li>
          <li>
            When you open a coding exercise, the code editor&apos;s files are loaded from the jsDelivr CDN,
            which receives your IP address and browser details as with any web request.
          </li>
        </ul>

        <h2 className={h2}>Google sign-in</h2>
        <p>
          If you choose &quot;Continue with Google&quot;, CourseNest asks only for the basic &quot;openid
          email profile&quot; permission. Google then shares your Google account id, email address, name and
          profile picture link. CourseNest keeps only the account id and email address (your username is
          made from the email address) and uses them only to sign you in. It cannot see anything else in
          your Google account. CourseNest&apos;s use of information received from Google APIs adheres to the{" "}
          <Ext href={GOOGLE_POLICY}>Google API Services User Data Policy</Ext>, including the Limited Use
          requirements.
        </p>

        <h2 className={h2}>Cookies</h2>
        <p>
          CourseNest sets one cookie: a session cookie that keeps you signed in (and holds the Google
          sign-in check while it happens). It is strictly necessary, is not used for tracking and expires
          after one day. While you take a quiz, your answers are also kept in your browser&apos;s session
          storage so a reload does not lose them. Your browser&apos;s local storage also keeps the time this
          browser was last confirmed signed in, only to show the right page while CourseNest loads; it
          holds no personal data and is removed when you sign out.
        </p>

        <h2 className={h2}>How long data is kept and how to delete it</h2>
        <ul className={list}>
          <li>
            Your account and what you added are kept until they are deleted. There is no button to delete
            an account yourself: email <Contact /> to ask, and your account and personal data will be deleted.
            Backups that still hold them expire within 7 days.
          </li>
          <li>
            When an instructor deletes a course, all of its content, submissions, grades, quiz attempts and
            notes are deleted with it. If you leave a course, your submissions, grades, quiz attempts and
            edits to the shared notes stay stored in it; email <Contact /> to have them deleted.
          </li>
          <li>
            You can change your username, email address, about text, picture and password in your profile
            at any time.
          </li>
        </ul>

        <h2 className={h2}>Demo accounts</h2>
        <p>
          The demo accounts are shared: their sign-in details are public and cannot be changed, and
          everything in them is reset every night. Do not put personal information in a demo account.
          The demo course and any course a demo account runs are deleted every night with everything in
          them (the demo course is then recreated), and their staff accounts are public, so anyone can see your username,
          submissions and grades there. Demo accounts never see email addresses. Do not join them with your own account.
        </p>

        <h2 className={h2}>Changes</h2>
        <p>
          If this policy changes, the new version is posted on this page with a new effective date.
        </p>
      </article>
    </main>
  );
}
