import {
  Check,
  Copy,
  Link2,
  Loader2,
  Radio,
  Scissors,
  Send,
  Share2,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AvailabilityGrid } from '../components/AvailabilityGrid';
import { Avatar } from '../components/Avatar';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { HeroWindow } from '../components/HeroWindow';
import { MessageBubble } from '../components/MessageBubble';
import { OptionRow } from '../components/OptionRow';
import {
  decodeEvent,
  encodeEvent,
  extractPayloadFromLink,
  sanitizeText,
} from '../lib/codec';
import { dayLabel, fmtRange, nowMinutesSince2026 } from '../lib/dates';
import { DEMO_247_EVENT, DEMO_EVENT } from '../lib/demo';
import { mergeEvents } from '../lib/merge';
import { buildWhatsAppMessage } from '../lib/message';
import { saveParticipantSlotsInDb, subscribeToPlan } from '../lib/planStore';
import { getCachedShortUrl, shortenPlanUrl } from '../lib/shorten';
import { maskToSlots, slotsToMask } from '../lib/slots';
import {
  getParticipantCredential,
  loadSavedName,
  saveName,
} from '../lib/storage';
import { bestWindows } from '../lib/windows';
import { buildPlanUrl, navigate } from '../router';
import { THEMES } from '../themes';
import type { PlanEvent, RecentPlan, ThemeId } from '../types';

type PlanPageProps =
  | {
      mode: 'db';
      planId: string;
      theme: ThemeId;
      onRememberPlan: (p: RecentPlan) => void;
      onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
    }
  | {
      mode: 'demo';
      variant: 'standard' | '247';
      theme: ThemeId;
      onRememberPlan: (p: RecentPlan) => void;
      onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
    }
  | {
      mode: 'legacy';
      payload: string;
      theme: ThemeId;
      onRememberPlan: (p: RecentPlan) => void;
      onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
    };

export function PlanPage(props: PlanPageProps) {
  const { theme, onRememberPlan, onToast } = props;
  const copy = THEMES[theme];

  const [plan, setPlan] = useState<PlanEvent | null>(null);
  const [loading, setLoading] = useState(props.mode === 'db');
  const [notFound, setNotFound] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');

  const [visitorName, setVisitorName] = useState(() => loadSavedName());
  const [slots, setSlots] = useState<boolean[]>([]);
  const [saving, setSaving] = useState(false);
  const [justSavedMsg, setJustSavedMsg] = useState('');
  const [legacyMergeInput, setLegacyMergeInput] = useState('');
  const [copiedFlag, setCopiedFlag] = useState<'msg' | 'link' | null>(null);
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [useShortUrl, setUseShortUrl] = useState(false);
  const [shortening, setShortening] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const prevPeopleCountRef = useRef<number | null>(null);
  const prefilledForPlanIdRef = useRef<string | null>(null);

  // Load / subscribe depending on route mode
  useEffect(() => {
    setNotFound(false);
    setJustSavedMsg('');
    prevPeopleCountRef.current = null;
    prefilledForPlanIdRef.current = null;

    if (props.mode === 'demo') {
      const demo = props.variant === '247' ? DEMO_247_EVENT : DEMO_EVENT;
      setPlan(demo);
      setLoading(false);
      setSyncStatus('Interactive demo mode · Try tapping hours or testing how winners update');
      const total = demo.days * (demo.b - demo.a);
      setSlots(new Array<boolean>(total).fill(false));
      return;
    }

    if (props.mode === 'legacy') {
      const decoded = decodeEvent(props.payload);
      if (!decoded) {
        setPlan(null);
        setNotFound(true);
        setLoading(false);
        return;
      }
      setPlan(decoded);
      setLoading(false);
      setSyncStatus('Link-encoded plan · Replies travel inside the URL');
      const total = decoded.days * (decoded.b - decoded.a);
      const savedN = loadSavedName().trim().toLowerCase();
      const mine = savedN
        ? decoded.people.find((p) => p.name.trim().toLowerCase() === savedN)
        : undefined;
      setSlots(mine ? maskToSlots(mine.mask, total) : new Array<boolean>(total).fill(false));
      return;
    }

    // DB live mode
    setLoading(true);
    setSyncStatus('Connecting to live database...');
    const unsub = subscribeToPlan(props.planId, {
      onPlan: (livePlan) => {
        setLoading(false);
        setNotFound(false);
        setPlan(livePlan);

        onRememberPlan({
          id: livePlan.id,
          title: livePlan.title,
          start: livePlan.start,
          days: livePlan.days,
          a: livePlan.a,
          b: livePlan.b,
          theme: livePlan.theme || theme,
          source: 'db',
          savedAt: Date.now(),
        });

        const total = livePlan.days * (livePlan.b - livePlan.a);

        // Prefill user's own slots once on first load if they already responded on this device
        if (prefilledForPlanIdRef.current !== livePlan.id) {
          prefilledForPlanIdRef.current = livePlan.id;
          const cred = getParticipantCredential(livePlan.id);
          const mine = cred
            ? livePlan.people.find((p) => p.id === cred.participantId)
            : undefined;
          if (mine) {
            setVisitorName(mine.name);
            setSlots(maskToSlots(mine.mask, total));
          } else {
            setSlots(new Array<boolean>(total).fill(false));
          }
        }

        // Notify if another friend updates live while user is on page
        if (
          prevPeopleCountRef.current !== null &&
          livePlan.people.length > prevPeopleCountRef.current
        ) {
          onToast('A friend just added their availability live!', 'info');
        }
        prevPeopleCountRef.current = livePlan.people.length;

        setSyncStatus(
          `Live database synced · ${livePlan.people.length} ${
            livePlan.people.length === 1 ? 'person' : 'people'
          } responded`
        );
      },
      onNotFound: () => {
        setLoading(false);
        setPlan(null);
        setNotFound(true);
      },
      onError: (err) => {
        setLoading(false);
        setSyncStatus('Connection issue — check network or permissions.');
        onToast(err.message.slice(0, 100), 'error');
      },
    });

    return () => unsub();
  }, [
    props.mode,
    props.mode === 'db' ? props.planId : '',
    props.mode === 'demo' ? props.variant : '',
    props.mode === 'legacy' ? props.payload : '',
  ]);

  const daysList = useMemo(() => {
    if (!plan) return [];
    return Array.from({ length: plan.days }, (_, i) => dayLabel(plan.start, i));
  }, [plan]);

  const groupCounts = useMemo(() => {
    if (!plan || plan.people.length === 0) return undefined;
    const total = plan.days * (plan.b - plan.a);
    const counts = new Array<number>(total).fill(0);
    for (const p of plan.people) {
      const pSlots = maskToSlots(p.mask, total);
      for (let i = 0; i < total; i++) {
        if (pSlots[i]) counts[i] += 1;
      }
    }
    return counts;
  }, [plan]);

  const windows = useMemo(() => {
    if (!plan) return [];
    return bestWindows(plan, 3, 1);
  }, [plan]);

  const shareUrl = useMemo(() => {
    if (!plan) return window.location.href;
    if (props.mode === 'db') return buildPlanUrl(plan.id);
    if (props.mode === 'legacy') {
      const enc = encodeEvent(plan);
      if (enc.ok) {
        return `${window.location.origin}${window.location.pathname}#/g/${enc.payload}`;
      }
    }
    return window.location.href;
  }, [plan, props.mode]);

  useEffect(() => {
    const cached = getCachedShortUrl(shareUrl);
    if (cached) {
      setShortUrl(cached);
    } else {
      setShortUrl(null);
      setUseShortUrl(false);
    }
  }, [shareUrl]);

  const activeShareUrl = useShortUrl && shortUrl ? shortUrl : shareUrl;

  const whatsAppText = useMemo(() => {
    if (!plan) return '';
    return buildWhatsAppMessage(plan, activeShareUrl, windows[0]);
  }, [plan, activeShareUrl, windows]);

  const selectedCount = slots.filter(Boolean).length;

  const handleSaveSlots = async () => {
    if (!plan) return;
    const cleanName = sanitizeText(visitorName, 24);
    if (!cleanName) {
      onToast('Please enter your name first.', 'error');
      return;
    }
    if (selectedCount === 0) {
      onToast('Tap or drag at least 1 free hour before saving.', 'error');
      return;
    }

    saveName(cleanName);
    const mask = slotsToMask(slots);
    setSaving(true);
    setJustSavedMsg('');

    try {
      if (props.mode === 'db') {
        const res = await saveParticipantSlotsInDb(plan, cleanName, mask);
        const msg = res.isUpdate
          ? 'Updated live! Everyone with this link sees your changes.'
          : 'Saved live! Friends opening this link see your hours.';
        setJustSavedMsg(msg);
        setConfettiKey((k) => k + 1);
        onToast(msg, 'success');
      } else {
        // Demo or legacy mode updates local/hash state
        const u = nowMinutesSince2026();
        const others = plan.people.filter(
          (p) => p.name.trim().toLowerCase() !== cleanName.toLowerCase()
        );
        const nextPlan: PlanEvent = {
          ...plan,
          people: [...others, { name: cleanName, mask, u }].sort((a, b) =>
            a.name.localeCompare(b.name)
          ),
        };
        if (props.mode === 'legacy') {
          const enc = encodeEvent(nextPlan);
          if (!enc.ok) {
            onToast('Too many replies for a URL-only link. Create a live DB plan instead!', 'error');
            return;
          }
          window.location.hash = `#/g/${enc.payload}`;
        }
        setPlan(nextPlan);
        const msg =
          props.mode === 'demo'
            ? 'Demo updated locally! Create a real plan to share with friends.'
            : 'Updated link! Copy the new message for WhatsApp.';
        setJustSavedMsg(msg);
        setConfettiKey((k) => k + 1);
        onToast(msg, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save slots.';
      onToast(msg.slice(0, 120), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleShortenLink = async () => {
    if (shortUrl) {
      const nextUse = !useShortUrl;
      setUseShortUrl(nextUse);
      onToast(
        nextUse ? `Short link active: ${shortUrl}` : 'Switched back to full Fursat link.',
        'info'
      );
      return;
    }

    setShortening(true);
    try {
      const shortened = await shortenPlanUrl(shareUrl);
      setShortUrl(shortened);
      setUseShortUrl(true);
      onToast(`Shortened to ${shortened} for WhatsApp!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not shorten link right now.';
      onToast(msg, 'error');
    } finally {
      setShortening(false);
    }
  };

  const handleCopy = async (kind: 'msg' | 'link') => {
    const text = kind === 'msg' ? whatsAppText : activeShareUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(kind);
      onToast(
        kind === 'msg'
          ? 'WhatsApp message copied! Paste it in your group.'
          : 'Plan link copied! Anyone opening it sees live updates.',
        'success'
      );
      setTimeout(() => setCopiedFlag(null), 2000);
    } catch {
      onToast('Copy failed — please select and copy the text manually.', 'error');
    }
  };

  const handleShareWhatsApp = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: plan ? `Fursat: ${plan.title}` : 'Fursat Plan',
          text: whatsAppText,
          url: activeShareUrl,
        });
        return;
      } catch {
        // Fallback to wa.me URL
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(whatsAppText)}`;
    window.location.assign(waUrl);
  };

  const handleMergeLegacy = () => {
    if (!plan) return;
    const payload = extractPayloadFromLink(legacyMergeInput);
    if (!payload) {
      onToast('Paste a valid Fursat #/g/... link to merge.', 'error');
      return;
    }
    const other = decodeEvent(payload);
    if (!other) {
      onToast('That link appears broken or incomplete.', 'error');
      return;
    }
    const merged = mergeEvents(plan, other);
    if ('error' in merged) {
      onToast('That link belongs to a different plan.', 'error');
      return;
    }
    setPlan(merged);
    setLegacyMergeInput('');
    onToast(`Merged ${merged.people.length} total replies!`, 'success');
  };

  // Loading Skeleton
  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="surface-panel p-8 space-y-6 animate-pulse">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} />
            <p className="font-bold text-base">Loading live plan from database...</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 h-72 rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }} />
            <div className="lg:col-span-5 h-72 rounded-xl" style={{ backgroundColor: 'var(--bg-subtle)' }} />
          </div>
        </div>
      </main>
    );
  }

  // Error / Broken / Not Found state
  if (notFound || !plan) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-14">
        <div className="surface-panel p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 mx-auto" style={{ color: 'var(--accent)' }} />
          <p className="font-urdu text-xl font-bold" lang="ur" dir="rtl" style={{ color: 'var(--accent)' }}>
            یہ لنک ٹوٹا ہوا یا نامکمل لگتا ہے
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold">
            This plan link could not be found
          </h1>
          <p className="text-sm sm:text-base" style={{ color: 'var(--muted)' }}>
            The link may have been cut off when pasted, or the plan ID does not exist. Start a fresh 24/7 plan in seconds.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-primary px-6 py-3 text-sm font-bold cursor-pointer"
            >
              Create a new plan
            </button>
          </div>
        </div>
      </main>
    );
  }

  const primaryWin = windows[0];
  const secondaryWins = windows.slice(1, 3);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">
      <ConfettiBurst burstKey={confettiKey} theme={theme} />
      {/* Plan Header & Live Process Feedback Strip */}
      <section className="surface-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            {props.mode === 'demo' ? 'Interactive Demo Plan' : 'Live Shared Plan'} · {plan.days} days · {fmtRange(plan.a, plan.b, 'ui')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold truncate">
            {plan.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold"
            style={{ color: 'var(--muted)' }}
          >
            <Radio className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            {syncStatus}
          </span>
          <button
            type="button"
            onClick={() => handleCopy('link')}
            className="btn-secondary px-3.5 py-2 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedFlag === 'link' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                Link copied
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" aria-hidden="true" />
                Copy link
              </>
            )}
          </button>
        </div>
      </section>

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Step 1 — Pick Your 24/7 Hours */}
        <section className="lg:col-span-7 surface-panel p-5 sm:p-7 space-y-5">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Step 1 of 2 · Mark your free hours
            </p>
            <p
              className="font-urdu text-lg font-bold"
              lang="ur"
              dir="rtl"
              style={{ color: 'var(--accent)', textAlign: 'left' }}
            >
              {copy.pickUrdu}
            </p>
            <h2 className="font-display text-2xl font-extrabold">{copy.pickHeading}</h2>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              {copy.pickSubtitle}
            </p>
          </div>

          {/* Name input */}
          <div className="space-y-1.5">
            <label htmlFor="participant-name" className="block text-sm font-bold">
              Your name
            </label>
            <input
              id="participant-name"
              type="text"
              maxLength={24}
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Enter your first name (e.g. Saad)"
              className="w-full sm:max-w-sm px-3.5 py-2.5 text-sm font-semibold rounded-xl"
              style={{
                backgroundColor: 'var(--row-bg)',
                border: 'var(--row-border)',
                color: 'var(--ink)',
              }}
            />
          </div>

          {/* 24/7 Interactive Grid */}
          <AvailabilityGrid
            days={daysList}
            a={plan.a}
            b={plan.b}
            value={slots}
            onChange={setSlots}
            groupCounts={groupCounts}
            totalPeople={plan.people.length}
            bestWin={primaryWin}
          />

          {/* Submit Footer with continuous user feedback */}
          <div
            className="pt-4 border-t flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            style={{ borderColor: 'rgba(120, 100, 80, 0.2)' }}
          >
            <div className="space-y-0.5">
              <p className="text-sm font-bold tabular-nums">
                {selectedCount} {selectedCount === 1 ? 'hour' : 'hours'} marked
              </p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                {!visitorName.trim()
                  ? 'Enter your name above to save'
                  : selectedCount === 0
                  ? 'Tap or drag at least 1 hour on the grid'
                  : justSavedMsg || 'Ready — tap Save so everyone sees your slots'}
              </p>
            </div>

            <button
              type="button"
              disabled={saving || !visitorName.trim() || selectedCount === 0}
              onClick={handleSaveSlots}
              className="btn-primary px-6 py-3 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Saving live...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {copy.pickButton}
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right: Step 2 — Live Group Results & WhatsApp Share */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="surface-panel p-5 sm:p-7 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                Step 2 of 2 · Live group summary
              </p>
              <p
                className="font-urdu text-lg font-bold"
                lang="ur"
                dir="rtl"
                style={{ color: 'var(--accent)', textAlign: 'left' }}
              >
                {plan.people.length <= 1 ? copy.waitingUrdu : copy.resultsUrdu}
              </p>
              <h2 className="font-display text-2xl font-extrabold">
                {plan.people.length === 0
                  ? 'Waiting for first reply'
                  : plan.people.length === 1
                  ? 'Share link with your group'
                  : 'Best shared windows'}
              </h2>
            </div>

            {/* Best window / empty states */}
            {plan.people.length === 0 ? (
              <div className="option-row p-5 space-y-2">
                <p className="font-bold text-sm">No hours saved yet</p>
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Mark your free hours on the left and tap Save — then send the link to your friends on WhatsApp.
                </p>
              </div>
            ) : !primaryWin ? (
              <div className="option-row p-5 space-y-3">
                <p className="font-bold text-base">No shared hour yet</p>
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Right now no single hour overlaps across the group. Ask friends to add a few more slots or start a wider 24/7 plan.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <HeroWindow
                  win={primaryWin}
                  start={plan.start}
                  people={plan.people}
                  theme={theme}
                />

                {secondaryWins.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                      Other good options
                    </p>
                    {secondaryWins.map((w) => (
                      <OptionRow
                        key={`${w.day}-${w.start}-${w.end}`}
                        win={w}
                        start={plan.start}
                        people={plan.people}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Participants list */}
            {plan.people.length > 0 && (
              <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'rgba(120, 100, 80, 0.2)' }}>
                <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--muted)' }}>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    Responded ({plan.people.length})
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {plan.people.map((p, idx) => {
                    const hrs = maskToSlots(p.mask, plan.days * (plan.b - plan.a)).filter(Boolean).length;
                    return (
                      <div
                        key={p.id || `${p.name}-${idx}`}
                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--ink)',
                        }}
                      >
                        <Avatar name={p.name} index={idx} />
                        <span>{p.name}</span>
                        <span className="tabular-nums" style={{ color: 'var(--muted)' }}>
                          {hrs}h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* WhatsApp Bubble & Share Actions */}
            <div className="pt-3 border-t space-y-3" style={{ borderColor: 'rgba(120, 100, 80, 0.2)' }}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  Ready for WhatsApp
                </p>
                <button
                  type="button"
                  disabled={shortening}
                  onClick={handleShortenLink}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: useShortUrl ? 'var(--ink)' : 'var(--bg-subtle)',
                    color: useShortUrl ? 'var(--panel-bg)' : 'var(--ink)',
                  }}
                >
                  {shortening ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      Shortening...
                    </>
                  ) : (
                    <>
                      <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
                      {shortUrl
                        ? useShortUrl
                          ? 'Using short link (undo)'
                          : 'Use short link'
                        : 'Shorten link'}
                    </>
                  )}
                </button>
              </div>
              {useShortUrl && shortUrl && (
                <p className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                  Shortened for WhatsApp ({shortUrl.length} chars vs {shareUrl.length} chars): {shortUrl}
                </p>
              )}
              <MessageBubble text={whatsAppText} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy('msg')}
                  className="btn-primary py-3 px-4 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedFlag === 'msg' ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      {copy.copyButton}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="btn-secondary py-3 px-4 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  Share on WhatsApp
                </button>
              </div>
            </div>

            {/* Optional legacy offline link merge */}
            {props.mode === 'legacy' && (
              <details className="pt-2 text-sm">
                <summary className="font-bold cursor-pointer" style={{ color: 'var(--muted)' }}>
                  Merge a friend’s offline #/g/ link
                </summary>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={legacyMergeInput}
                    onChange={(e) => setLegacyMergeInput(e.target.value)}
                    placeholder="Paste friend's Fursat link..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg"
                    style={{
                      backgroundColor: 'var(--row-bg)',
                      border: 'var(--row-border)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleMergeLegacy}
                    className="btn-secondary px-3 py-2 text-xs font-bold cursor-pointer"
                  >
                    Merge
                  </button>
                </div>
              </details>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
