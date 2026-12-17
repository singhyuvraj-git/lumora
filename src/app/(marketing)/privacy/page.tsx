import Link from "next/link";
import { ShieldCheck, Lock, EyeOff, Download } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Privacy & Student Safety",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-medium text-teal">
          <ShieldCheck className="h-3.5 w-3.5" />
          Student Privacy &amp; Minor Safety
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          Privacy-conscious by design
        </h1>
        <p className="text-muted leading-relaxed">
          Lumora is built to support students of all ages without selling data,
          tracking across sites, or exposing minors to public profiles.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-6 space-y-2">
            <EyeOff className="h-5 w-5 text-teal" />
            <h2 className="font-serif text-lg font-semibold">Data minimisation for school learners</h2>
            <p className="text-sm text-muted leading-relaxed">
              We never ask for date of birth, phone numbers, home addresses, or
              profile photos. School students may use a first name or nickname,
              and parent/guardian acknowledgment is collected at registration.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 space-y-2">
            <Lock className="h-5 w-5 text-teal" />
            <h2 className="font-serif text-lg font-semibold">Private by default</h2>
            <p className="text-sm text-muted leading-relaxed">
              There are no public student profiles, leaderboards, or student-to-student
              messaging. Your study materials, doubt chats, and quiz history are
              strictly scoped to your account on the server.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4 text-sm text-ink-soft leading-relaxed">
          <h2 className="font-serif text-xl font-semibold text-ink">
            What we store and why
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Account &amp; Academic Profile:</strong> Name, email, hashed
              password, category (School/College), grade or year, board/institution
              (optional), subjects, and learning mode so AI explanations match your level.
            </li>
            <li>
              <strong>Learning Activity:</strong> Lesson progress, active study
              time, quiz attempts, saved AI notes, and focus session history—used
              solely to power your dashboard and personalised recommendations.
            </li>
            <li>
              <strong>No Invasive Monitoring:</strong> Focus insights use only
              voluntary session timers, pause counts, and optional self-ratings.
              Lumora never accesses your camera or microphone and never claims any
              medical or clinical diagnosis.
            </li>
            <li>
              <strong>AI Processing:</strong> Prompts sent to configured AI
              providers include only your academic profile and the topic/excerpt
              you asked about.
            </li>
          </ul>
          <div className="pt-2 flex items-center gap-2 text-teal font-medium">
            <Download className="h-4 w-4" />
            <span>
              You can export all your data as JSON or permanently delete your
              account anytime from{" "}
              <Link href="/settings/account" className="underline">
                Account Settings
              </Link>
              .
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
