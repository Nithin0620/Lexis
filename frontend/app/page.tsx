"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Layers,
  ListChecks,
  Mic,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getToken } from "@/lib/api";
import styles from "./page.module.css";

interface Feature {
  icon: LucideIcon;
  number: string;
  title: string;
  body: string;
  tag: string;
}

interface Step {
  icon: LucideIcon;
  number: string;
  title: string;
  body: string;
}

interface Faq {
  question: string;
  answer: string;
}

const features: Feature[] = [
  {
    icon: AudioLines,
    number: "01",
    title: "Exact speaker attribution",
    body: "Every utterance is tied to the LiveKit participant track that produced it. No probabilistic diarization, no shuffled names.",
    tag: "Identity / precise",
  },
  {
    icon: Bot,
    number: "02",
    title: "A gated AI participant",
    body: "Lexis listens to everything, but only reaches the language model after a whole-word wake phrase. Quiet conversations stay quiet.",
    tag: "Assistant / on your terms",
  },
  {
    icon: Layers,
    number: "03",
    title: "On-demand meeting context",
    body: "When the agent needs history, it retrieves ranked transcript lines instead of carrying the entire meeting into every prompt.",
    tag: "Retrieval / compact",
  },
  {
    icon: Zap,
    number: "04",
    title: "Natural barge-in",
    body: "Interruption is a first-class signal. Voice activity detection cuts the agent off the moment a human takes the floor back.",
    tag: "Conversation / fluid",
  },
  {
    icon: BarChart3,
    number: "05",
    title: "Per-participant analytics",
    body: "Speaking time, word counts, AI interactions, token usage, and latency are attributed to the person who created them.",
    tag: "Telemetry / granular",
  },
  {
    icon: FileText,
    number: "06",
    title: "Decision-ready recaps",
    body: "Calls close with an executive overview, key decisions, action items, and individual contribution summaries.",
    tag: "Intelligence / structured",
  },
];

const steps: Step[] = [
  {
    icon: Users,
    number: "STEP 01",
    title: "Open a room",
    body: "Create a persistent room, set the AI instructions, and invite your team with a code.",
  },
  {
    icon: Mic,
    number: "STEP 02",
    title: "Talk naturally",
    body: "Lexis transcribes each participant in real time and attributes every segment to the right voice.",
  },
  {
    icon: Sparkles,
    number: "STEP 03",
    title: "Address the agent",
    body: "Say the wake phrase when you want Lexis in. Ask a question, request context, or test an idea out loud.",
  },
  {
    icon: ListChecks,
    number: "STEP 04",
    title: "Leave with a record",
    body: "The conversation becomes a searchable transcript, a contribution map, and a structured recap.",
  },
];

const faqs: Faq[] = [
  {
    question: "How does Lexis know who said what?",
    answer:
      "Each participant joins with their own WebRTC audio track and identity token. Lexis uses that track directly, so attribution is exact instead of inferred by a separate diarization model.",
  },
  {
    question: "Does the AI respond to everything said in a meeting?",
    answer:
      "No. Transcription and persistence stay active for the whole call, but the language model is gated behind a whole-word wake phrase. Ordinary conversation produces transcript rows and no LLM request.",
  },
  {
    question: "Can a human interrupt Lexis AI?",
    answer:
      "Yes. Silero voice activity detection detects the interruption and stops the agent's audio track immediately, returning the floor to the speaker.",
  },
  {
    question: "What happens when the call ends?",
    answer:
      "Lexis generates an executive overview, key decisions, action items with owners and deadlines, and a contribution summary for each participant.",
  },
  {
    question: "Can the agent refer back to earlier in the meeting?",
    answer:
      "Yes. A context tool retrieves compact, query-ranked transcript lines on demand instead of stuffing the full transcript into every prompt.",
  },
];

function SectionHeading({
  kicker,
  title,
  intro,
}: {
  kicker: string;
  title: ReactNode;
  intro: string;
}) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <span className={styles.kicker}>{kicker}</span>
        <h2 className={styles.sectionTitle}>{title}</h2>
      </div>
      <p className={styles.sectionIntro}>{intro}</p>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
  }, [router]);

  return (
    <div className={styles.page}>
      <nav className={`lexis-nav ${styles.nav}`} aria-label="Primary navigation">
        <div className={styles.navInner}>
          <Link href="/" className={styles.brand} aria-label="Lexis home">
            <span className={styles.brandMark} aria-hidden="true" />
            <span>LEXIS</span>
          </Link>

          <div className={styles.navLinks}>
            <a href="#platform" className={styles.navLink}>
              Platform
            </a>
            <a href="#workflow" className={styles.navLink}>
              How it works
            </a>
            <a href="#intelligence" className={styles.navLink}>
              Intelligence
            </a>
            <a href="#faq" className={styles.navLink}>
              FAQ
            </a>
          </div>

          <div className={styles.navActions}>
            <Link href="/login" className={styles.navSignIn}>
              Sign in
            </Link>
            <Link href="/register" className={`btn btn--solid btn--sm ${styles.navCta}`}>
              Get started <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className={styles.hero}>
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div className={`${styles.heroCopy} fade-in-up`}>
              <span className={styles.eyebrow}>
                <span className={styles.eyebrowPulse} aria-hidden="true" />
                Voice intelligence for real meetings
              </span>

              <h1 className={styles.heroTitle}>
                Every voice.
                <br />
                <span>Every detail.</span>
              </h1>

              <p className={styles.heroLead}>
                Lexis turns live group conversations into exact transcripts, governed AI participation,
                and decision-ready summaries — without ever guessing who said what.
              </p>

              <div className={styles.heroActions}>
                <Link href="/register" className={`btn btn--solid ${styles.primaryBtn}`}>
                  Get started <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link href="/login" className="btn btn--ghost">
                  Sign in
                </Link>
              </div>

              <Link href="/login" className={styles.inviteLink}>
                I have an invite key <ArrowRight size={12} aria-hidden="true" />
              </Link>

              <div className={styles.heroProof}>
                <span>Exact attribution</span>
                <span>Wake-word gate</span>
                <span>Live + after-call intelligence</span>
              </div>
            </div>

            <div className={`${styles.heroVisual} fade-in-up`} aria-hidden="true">
              <div className={styles.visualStage}>
                <div className={styles.visualHalo} />

                <div className={styles.appWindow}>
                  <div className={styles.windowBar}>
                    <div className={styles.windowDots}>
                      <span />
                      <span />
                      <span />
                    </div>
                    <span>Product sync / live</span>
                    <span className={styles.windowTime}>00:24:18</span>
                  </div>

                  <div className={styles.windowGrid}>
                    <div className={styles.transcriptPane}>
                      <div className={styles.paneHead}>
                        <span>Live transcript</span>
                        <span className={styles.liveTag}>Live</span>
                      </div>

                      <div className={styles.transcriptRows}>
                        <div className={styles.transcriptRow}>
                          <span className={styles.avatar}>AM</span>
                          <div>
                            <div className={styles.speaker}>
                              Avery M. <span>01:12</span>
                            </div>
                            <p className={styles.transcriptText}>
                              The rollout is blocked on the permissions review. Can we settle the owner today?
                            </p>
                          </div>
                        </div>

                        <div className={styles.transcriptRow}>
                          <span className={styles.avatar}>JK</span>
                          <div>
                            <div className={styles.speaker}>
                              Jordan K. <span>01:19</span>
                            </div>
                            <p className={styles.transcriptText}>
                              I can take it. Give me the audit log and I&apos;ll have the decision by Thursday.
                            </p>
                          </div>
                        </div>

                        <div className={`${styles.transcriptRow} ${styles.aiRow}`}>
                          <span className={styles.avatar}>
                            <Sparkles size={13} />
                          </span>
                          <div>
                            <div className={styles.speaker}>
                              Lexis AI <span>01:24</span>
                            </div>
                            <p className={styles.transcriptText}>
                              Decision captured: Jordan owns the permissions review, due Thursday.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className={styles.sidePane}>
                      <div className={styles.agentCard}>
                        <div className={styles.agentTop}>
                          <span>Agent</span>
                          <Bot size={15} />
                        </div>
                        <div className={styles.agentName}>Lexis AI</div>
                        <div className={styles.wave}>
                          <span className="wave-bar" />
                          <span className="wave-bar" />
                          <span className="wave-bar" />
                          <span className="wave-bar" />
                          <span className="wave-bar" />
                        </div>
                        <div className={styles.agentStatus}>Listening — gated</div>
                        <div className={styles.wakePill}>“Hey Lexis”</div>
                      </div>

                      <div className={styles.sideStats}>
                        <div className={styles.sideStat}>
                          <span>Speaker match</span>
                          <strong>1:1</strong>
                        </div>
                        <div className={styles.sideStat}>
                          <span>LLM calls</span>
                          <strong>0 → 1</strong>
                        </div>
                        <div className={styles.sideStat}>
                          <span>Diarization</span>
                          <strong>None</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={styles.floatCard}>
                  <div className={styles.floatLabel}>
                    <Check size={12} /> Decision captured
                  </div>
                  <div className={styles.floatValue}>Jordan owns the permissions review · Thu</div>
                </div>

                <div className={styles.floatBadge}>
                  <ShieldCheck size={14} /> Attribution 100%
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.signalBar} aria-label="Platform highlights">
          <div className={`${styles.container} ${styles.signalGrid}`}>
            <div className={styles.signalItem}>
              <AudioLines size={19} className={styles.signalIcon} aria-hidden="true" />
              <div className={styles.signalCopy}>
                <span className={styles.signalNumber}>01</span>
                <span className={styles.signalText}>Individual speaker tracks</span>
              </div>
            </div>
            <div className={styles.signalItem}>
              <Bot size={19} className={styles.signalIcon} aria-hidden="true" />
              <div className={styles.signalCopy}>
                <span className={styles.signalNumber}>02</span>
                <span className={styles.signalText}>Wake-word gated AI</span>
              </div>
            </div>
            <div className={styles.signalItem}>
              <Activity size={19} className={styles.signalIcon} aria-hidden="true" />
              <div className={styles.signalCopy}>
                <span className={styles.signalNumber}>03</span>
                <span className={styles.signalText}>Real-time conversation telemetry</span>
              </div>
            </div>
            <div className={styles.signalItem}>
              <FileText size={19} className={styles.signalIcon} aria-hidden="true" />
              <div className={styles.signalCopy}>
                <span className={styles.signalNumber}>04</span>
                <span className={styles.signalText}>Automated meeting briefs</span>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section} id="platform">
          <div className={styles.container}>
            <SectionHeading
              kicker="[ The platform ]"
              title={
                <>
                  One meeting.
                  <br />
                  Complete context.
                </>
              }
              intro="Lexis keeps the transcript, the intent, and the outcome connected — so nobody has to reconstruct a conversation from memory or a half-remembered action item."
            />

            <div className={styles.featureGrid}>
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article className={styles.featureCard} key={feature.number}>
                    <div className={styles.featureTop}>
                      <span className={styles.featureIcon}>
                        <Icon size={19} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <span className={styles.featureNumber}>{feature.number}</span>
                    </div>
                    <h3 className={styles.featureTitle}>{feature.title}</h3>
                    <p className={styles.featureBody}>{feature.body}</p>
                    <span className={styles.featureTag}>{feature.tag}</span>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className={styles.section} id="workflow">
          <div className={styles.container}>
            <SectionHeading
              kicker="[ How it works ]"
              title={
                <>
                  From room to recap,
                  <br />
                  without the busywork.
                </>
              }
              intro="Four steps turn a live conversation into a record your team can actually use. Nothing gets bolted on after the fact."
            />

            <div className={styles.steps}>
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <article className={styles.step} key={step.number}>
                    <span className={styles.stepNumber}>{step.number}</span>
                    <span className={styles.stepIcon}>
                      <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
                    </span>
                    <h3 className={styles.stepTitle}>{step.title}</h3>
                    <p className={styles.stepBody}>{step.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className={styles.section} id="intelligence">
          <div className={`${styles.container} ${styles.showcaseGrid}`}>
            <div>
              <span className={styles.kicker}>[ Precision by architecture ]</span>
              <h2 className={styles.sectionTitle}>
                Know who said what.
                <br />
                Instantly.
              </h2>
              <p className={styles.sectionIntro}>
                Most meeting tools guess at speaker identity after the call. Lexis starts with identity,
                because every voice arrives on its own channel. The result is a transcript you can trust
                while the conversation is still happening.
              </p>
              <ul className={styles.checkList}>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Attribution is derived from the participant token, not inferred from audio patterns.
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Finalized segments are persisted as they happen for live context retrieval.
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Contribution summaries map decisions and actions back to real people.
                </li>
              </ul>
            </div>

            <div className={styles.trackPanel} aria-hidden="true">
              <div className={styles.panelTitle}>
                <span>Attribution map / live</span>
                <strong>3 tracks</strong>
              </div>
              <div className={styles.trackRow}>
                <div className={styles.trackMeta}>
                  <span className={styles.trackDot} /> Participant 01 · Avery
                </div>
                <span className={styles.trackValue}>00:42 / 118 words</span>
                <div className={styles.trackBar}>
                  <div className={styles.trackFill} style={{ width: "72%" }} />
                </div>
              </div>
              <div className={styles.trackRow}>
                <div className={styles.trackMeta}>
                  <span className={styles.trackDot} /> Participant 02 · Jordan
                </div>
                <span className={styles.trackValue}>00:31 / 94 words</span>
                <div className={styles.trackBar}>
                  <div className={styles.trackFill} style={{ width: "54%" }} />
                </div>
              </div>
              <div className={styles.trackRow}>
                <div className={styles.trackMeta}>
                  <span className={`${styles.trackDot} ${styles.trackDotMuted}`} /> Lexis AI · Gated
                </div>
                <span className={styles.trackValue}>00:08 / 1 turn</span>
                <div className={styles.trackBar}>
                  <div className={styles.trackFill} style={{ width: "14%" }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={`${styles.container} ${styles.showcaseGrid} ${styles.showcaseReverse}`}>
            <div className={styles.gatePanel} aria-hidden="true">
              <div className={styles.panelTitle}>
                <span>Wake-word gate</span>
                <strong>StopResponse ready</strong>
              </div>
              <div className={styles.gateFlow}>
                <div className={styles.gateNode}>
                  <Mic size={17} strokeWidth={1.5} />
                  <span className={styles.gateNodeLabel}>Speech</span>
                </div>
                <ArrowRight size={15} className={styles.gateArrow} />
                <div className={styles.gateNode}>
                  <FileText size={17} strokeWidth={1.5} />
                  <span className={styles.gateNodeLabel}>Transcript</span>
                </div>
                <ArrowRight size={15} className={styles.gateArrow} />
                <div className={`${styles.gateNode} ${styles.gateNodeActive}`}>
                  <ShieldCheck size={17} strokeWidth={1.5} />
                  <span className={styles.gateNodeLabel}>Gate</span>
                </div>
                <ArrowRight size={15} className={styles.gateArrow} />
                <div className={styles.gateNode}>
                  <Sparkles size={17} strokeWidth={1.5} />
                  <span className={styles.gateNodeLabel}>LLM</span>
                </div>
              </div>
              <div className={styles.gateStates}>
                <div className={styles.gateState}>
                  <div className={styles.gateStateLabel}>Passable talk</div>
                  <div className={styles.gateStateValue}>Transcribed and persisted. Zero model calls.</div>
                </div>
                <div className={styles.gateState}>
                  <div className={styles.gateStateLabel}>“Hey Lexis”</div>
                  <div className={styles.gateStateValue}>Gate opens. Context retrieved. Voice generated.</div>
                </div>
              </div>
            </div>

            <div>
              <span className={styles.kicker}>[ Governed participation ]</span>
              <h2 className={styles.sectionTitle}>
                An AI teammate
                <br />
                that waits to be addressed.
              </h2>
              <p className={styles.sectionIntro}>
                Always-on listening should not mean always-on generation. Lexis keeps a complete live
                transcript while holding the language model behind an explicit, whole-word gate.
              </p>
              <ul className={styles.checkList}>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Ordinary conversation never triggers an LLM request or billed token.
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  A full wake phrase is required, so casual mentions do not hijack the floor.
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  Interruption stops synthesis immediately and gives the floor back to the human.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.container}>
            <SectionHeading
              kicker="[ Live analytics ]"
              title={
                <>
                  See the shape
                  <br />
                  of the conversation.
                </>
              }
              intro="Participation becomes visible as the meeting unfolds. Speaking time, word counts, AI interactions, and cost signals are tied to the person who generated them."
            />

            <div className={styles.analyticsPanel} aria-hidden="true">
              <div className={styles.panelTitle}>
                <span>Speaking distribution</span>
                <strong>Session 04</strong>
              </div>
              <div className={styles.barGrid}>
                <div className={styles.barRow}>
                  <span className={styles.barName}>Avery M.</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: "78%" }} />
                  </div>
                  <span className={styles.barValue}>12m</span>
                </div>
                <div className={styles.barRow}>
                  <span className={styles.barName}>Jordan K.</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: "56%" }} />
                  </div>
                  <span className={styles.barValue}>9m</span>
                </div>
                <div className={styles.barRow}>
                  <span className={styles.barName}>Sam R.</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: "34%" }} />
                  </div>
                  <span className={styles.barValue}>5m</span>
                </div>
                <div className={styles.barRow}>
                  <span className={styles.barName}>Lexis AI</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: "16%" }} />
                  </div>
                  <span className={styles.barValue}>2m</span>
                </div>
              </div>
              <div className={styles.analyticsFoot}>
                <div className={styles.analyticsMetric}>
                  <div className={styles.analyticsMetricLabel}>Words captured</div>
                  <div className={styles.analyticsMetricValue}>1,486</div>
                </div>
                <div className={styles.analyticsMetric}>
                  <div className={styles.analyticsMetricLabel}>AI turns</div>
                  <div className={styles.analyticsMetricValue}>03</div>
                </div>
                <div className={styles.analyticsMetric}>
                  <div className={styles.analyticsMetricLabel}>Wake gate blocks</div>
                  <div className={styles.analyticsMetricValue}>41</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.container}>
            <SectionHeading
              kicker="[ Built around the call ]"
              title={
                <>
                  Value before, during,
                  <br />
                  and after the meeting.
                </>
              }
              intro="Lexis is not another place to paste notes. It is part of the conversation, with a useful artifact at every stage."
            />

            <div className={styles.outcomeGrid}>
              <article className={styles.outcomeCard}>
                <Clock size={22} strokeWidth={1.5} className={styles.outcomeIcon} aria-hidden="true" />
                <h3 className={styles.outcomeTitle}>Before the call</h3>
                <ul className={styles.outcomeList}>
                  <li>Create a room with a persistent AI prompt.</li>
                  <li>Set the agent&apos;s scope and behavior once.</li>
                  <li>Share a code without reconfiguring every meeting.</li>
                </ul>
              </article>
              <article className={styles.outcomeCard}>
                <Workflow size={22} strokeWidth={1.5} className={styles.outcomeIcon} aria-hidden="true" />
                <h3 className={styles.outcomeTitle}>During the call</h3>
                <ul className={styles.outcomeList}>
                  <li>Watch a live, attributed transcript.</li>
                  <li>Ask the agent only when you need it.</li>
                  <li>Take the floor back at any moment.</li>
                </ul>
              </article>
              <article className={styles.outcomeCard}>
                <ListChecks size={22} strokeWidth={1.5} className={styles.outcomeIcon} aria-hidden="true" />
                <h3 className={styles.outcomeTitle}>After the call</h3>
                <ul className={styles.outcomeList}>
                  <li>Read a structured overview and decisions.</li>
                  <li>See action items with owners and deadlines.</li>
                  <li>Review each participant&apos;s contribution.</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className={styles.section} id="faq">
          <div className={`${styles.container} ${styles.faqGrid}`}>
            <div>
              <span className={styles.kicker}>[ FAQ ]</span>
              <h2 className={styles.sectionTitle}>Questions, answered.</h2>
              <p className={styles.sectionIntro}>
                The details matter when an AI joins a real conversation. Here are the ones people ask most.
              </p>
            </div>

            <div className={styles.faqList}>
              {faqs.map((faq) => (
                <details className={styles.faqItem} key={faq.question}>
                  <summary className={styles.faqQuestion}>
                    {faq.question}
                    <ChevronDown size={17} className={styles.faqChevron} aria-hidden="true" />
                  </summary>
                  <p className={styles.faqAnswer}>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.ctaSection}>
          <div className={styles.container}>
            <div className={styles.ctaPanel}>
              <span className={styles.kicker}>[ Start a better meeting ]</span>
              <h2 className={styles.ctaTitle}>Make every word count.</h2>
              <p className={styles.ctaCopy}>
                Create your first room, invite your team, and turn the next conversation into a clear,
                searchable record of what was said and decided.
              </p>
              <div className={styles.ctaActions}>
                <Link href="/register" className={`btn btn--solid ${styles.primaryBtn}`}>
                  Get started <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link href="/login" className="btn btn--ghost">
                  Sign in instead
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div>
              <Link href="/" className={styles.footerBrand}>
                <span className={styles.brandMark} aria-hidden="true" />
                <span>LEXIS</span>
              </Link>
              <p className={styles.footerNote}>
                Real-time meeting intelligence with exact speaker attribution, governed AI participation,
                and structured post-call recaps.
              </p>
            </div>

            <div>
              <span className={styles.footerHeading}>Product</span>
              <ul className={styles.footerLinks}>
                <li>
                  <a href="#platform">Platform</a>
                </li>
                <li>
                  <a href="#workflow">How it works</a>
                </li>
                <li>
                  <a href="#intelligence">Intelligence</a>
                </li>
                <li>
                  <a href="#faq">FAQ</a>
                </li>
              </ul>
            </div>

            <div>
              <span className={styles.footerHeading}>Account</span>
              <ul className={styles.footerLinks}>
                <li>
                  <Link href="/register">Get started</Link>
                </li>
                <li>
                  <Link href="/login">Sign in</Link>
                </li>
                <li>
                  <Link href="/dashboard">Dashboard</Link>
                </li>
                <li>
                  <Link href="/rooms">Rooms</Link>
                </li>
              </ul>
            </div>

            <div>
              <span className={styles.footerHeading}>Legal</span>
              <ul className={styles.footerLinks}>
                <li>
                  <a href="#">Privacy Notice</a>
                </li>
                <li>
                  <a href="#">Terms of Service</a>
                </li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <span>© {new Date().getFullYear()} Lexis</span>
            <span>Built for conversations that matter</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
