import { useEffect, useState, type FormEvent } from "react";
import { Heart, MessageCircle, Send, ThumbsUp, Trash2 } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";

type ReactionKind = "like" | "love";
type TestimonyReply = { id: string; authorName: string; message: string; createdAt: string };
type PrayerTestimony = {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
  reactions: { like: number; love: number; mine: ReactionKind | null };
  replies: TestimonyReply[];
};
type OwnerTokens = Record<string, string>;

const OWNER_TOKENS_KEY = "ccap-prayer-testimony-owner-tokens";
const VISITOR_TOKEN_KEY = "ccap-prayer-testimony-visitor-token";

function createBrowserToken() {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function getTestimonies(visitorToken: string): Promise<PrayerTestimony[]> {
  const response = await fetch(apiUrl("/api/public/testimonies"), {
    headers: { "X-Visitor-Token": visitorToken },
  });
  const data = (await response.json().catch(() => ({}))) as { error?: string; items?: PrayerTestimony[] };
  if (!response.ok) throw new Error(data.error ?? "Could not load answered prayers.");
  return data.items ?? [];
}

export default function PrayerTestimonies() {
  const [visitorToken, setVisitorToken] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [ownerTokens, setOwnerTokens] = useState<OwnerTokens>({});
  const [testimonies, setTestimonies] = useState<PrayerTestimony[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [feedError, setFeedError] = useState("");
  const [loading, setLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyNames, setReplyNames] = useState<Record<string, string>>({});
  const [replyMessages, setReplyMessages] = useState<Record<string, string>>({});
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [showShareForm, setShowShareForm] = useState(false);

  useEffect(() => {
    try {
      let token = window.localStorage.getItem(VISITOR_TOKEN_KEY);
      if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
        token = createBrowserToken();
        window.localStorage.setItem(VISITOR_TOKEN_KEY, token);
      }
      setVisitorToken(token);

      const storedOwners = window.localStorage.getItem(OWNER_TOKENS_KEY);
      if (storedOwners) {
        const parsed: unknown = JSON.parse(storedOwners);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) setOwnerTokens(parsed as OwnerTokens);
      }
      setStorageReady(true);
    } catch {
      setSubmitError("This browser cannot save your private delete access. Enable site storage before sharing a testimony.");
    }
  }, []);

  useEffect(() => {
    if (!visitorToken) return;
    let active = true;
    setLoading(true);
    getTestimonies(visitorToken)
      .then((items) => {
        if (active) {
          setTestimonies(items);
          setFeedError("");
        }
      })
      .catch((error: unknown) => {
        if (active) setFeedError(error instanceof Error ? error.message : "Could not load answered prayers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visitorToken]);

  async function refreshFeed() {
    const items = await getTestimonies(visitorToken);
    setTestimonies(items);
    setFeedError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitMessage("");
    setSubmitError("");
    setSubmitting(true);
    try {
      const response = await fetch(apiUrl("/api/public/testimonies"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName: authorName.trim(), message: message.trim(), consentToPublish: consent }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; id?: string; ownerToken?: string };
      if (!response.ok || !data.id || !data.ownerToken) throw new Error(data.error ?? "Could not share your testimony.");

      const nextOwners = { ...ownerTokens, [data.id]: data.ownerToken };
      setOwnerTokens(nextOwners);
      try {
        window.localStorage.setItem(OWNER_TOKENS_KEY, JSON.stringify(nextOwners));
        setRecoveryToken("");
      } catch {
        setRecoveryToken(data.ownerToken);
      }
      setAuthorName("");
      setMessage("");
      setConsent(false);
      setSubmitMessage("Thank you. Your testimony is now public, and this browser can remove it later.");
      await refreshFeed();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not share your testimony. Try again later.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReaction(testimonyId: string, kind: ReactionKind) {
    if (!visitorToken) return;
    setBusyAction(`${testimonyId}-reaction`);
    try {
      const response = await fetch(apiUrl(`/api/public/testimonies/${testimonyId}/reactions`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorToken, kind }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save your reaction.");
      await refreshFeed();
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Could not save your reaction.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleReply(event: FormEvent<HTMLFormElement>, testimonyId: string) {
    event.preventDefault();
    const replyMessage = replyMessages[testimonyId]?.trim() ?? "";
    if (!replyMessage) return;
    setBusyAction(`${testimonyId}-reply`);
    try {
      const response = await fetch(apiUrl(`/api/public/testimonies/${testimonyId}/replies`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName: replyNames[testimonyId]?.trim() ?? "", message: replyMessage }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not post your reply.");
      setReplyMessages((current) => ({ ...current, [testimonyId]: "" }));
      setReplyingTo(null);
      await refreshFeed();
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Could not post your reply.");
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDelete(testimonyId: string) {
    const ownerToken = ownerTokens[testimonyId];
    if (!ownerToken) return;
    setBusyAction(`${testimonyId}-delete`);
    try {
      const response = await fetch(apiUrl(`/api/public/testimonies/${testimonyId}`), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerToken }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not delete your testimony.");
      const nextOwners = { ...ownerTokens };
      delete nextOwners[testimonyId];
      setOwnerTokens(nextOwners);
      let couldClearSavedKey = true;
      try {
        window.localStorage.setItem(OWNER_TOKENS_KEY, JSON.stringify(nextOwners));
      } catch {
        couldClearSavedKey = false;
      }
      setConfirmDeleteId(null);
      await refreshFeed();
      if (!couldClearSavedKey) setFeedError("Your testimony was deleted, but this browser could not clear its saved delete key.");
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : "Could not delete your testimony.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Testimonies</p>
        <h2 className="mb-3 text-center text-3xl text-slate-900">Answered prayers</h2>
        <p className="mx-auto mb-8 max-w-2xl text-center leading-relaxed text-slate-600">
          Share how prayer has encouraged you, and encourage someone else in the parish.
        </p>

        <div className="mb-8 text-center">
          <button
            type="button"
            onClick={() => setShowShareForm((current) => !current)}
            aria-expanded={showShareForm}
            aria-controls="share-testimony-form"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-orange-700 px-5 py-3 font-medium text-white transition-colors hover:bg-orange-800"
          >
            {showShareForm ? "Close testimony form" : "Share a testimony"}
          </button>
        </div>

        {showShareForm ? (
          <div id="share-testimony-form" className="mb-10 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <p className="mb-2 text-center text-base font-semibold uppercase tracking-[0.14em] text-orange-800">Share</p>
            <h3 className="mb-2 text-2xl text-slate-900">Share an answered prayer</h3>
            <p className="mb-6 text-sm leading-relaxed text-slate-600">
              Your testimony will be public as soon as you submit it. Share only what you are comfortable making public, and do not include another person's private details without their permission.
            </p>
            <form className="space-y-5" onSubmit={handleSubmit}>
            {submitMessage ? <p role="status" className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">{submitMessage}</p> : null}
            {submitError ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{submitError}</p> : null}
            <div>
              <label htmlFor="testimony-author" className="mb-2 block text-sm font-medium text-slate-700">Name to display (optional)</label>
              <input id="testimony-author" value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={80} placeholder="Leave blank to post anonymously" className="w-full rounded-md border border-slate-300 px-4 py-3 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200" />
            </div>
            <div>
              <label htmlFor="testimony-message" className="mb-2 block text-sm font-medium text-slate-700">Your testimony</label>
              <textarea id="testimony-message" required minLength={12} maxLength={3000} rows={5} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share what you would like the parish to know..." className="w-full resize-y rounded-md border border-slate-300 px-4 py-3 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200" />
              <p className="mt-1 text-right text-sm text-slate-500">{message.length}/3000</p>
            </div>
            <div className="rounded-md bg-slate-50 p-4">
              <label htmlFor="testimony-consent" className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-700">
                <input id="testimony-consent" type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-4 accent-orange-700" />
                <span>I agree that this testimony and the name I provided may be shown publicly on the Mulanje Mission CCAP website, where visitors can react and reply.</span>
              </label>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">A private delete key is saved in this browser so you can remove your testimony later. Clearing this browser's site data will remove that access.</p>
            <button type="submit" disabled={submitting || !consent || !storageReady} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-orange-700 px-5 py-3 font-medium text-white transition-colors hover:bg-orange-800 disabled:cursor-not-allowed disabled:opacity-60">
              <Send className="size-4" aria-hidden />
              {submitting ? "Sharing..." : "Share testimony"}
            </button>
            {recoveryToken ? <p className="break-all rounded-md bg-amber-50 p-3 text-xs text-amber-900">Save this private delete key now: {recoveryToken}</p> : null}
          </form>
        </div>
        ) : null}

        {feedError ? <p role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{feedError}</p> : null}
        {loading ? <p className="py-8 text-center text-slate-600">Loading testimonies...</p> : null}

        <div className="space-y-5">
          {testimonies.map((testimony) => (
            <article key={testimony.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="whitespace-pre-wrap leading-relaxed text-slate-800">{testimony.message}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 text-sm text-slate-500">
                <span>{testimony.authorName} · {new Date(testimony.createdAt).toLocaleDateString()}</span>
                {ownerTokens[testimony.id] ? confirmDeleteId === testimony.id ? (
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-slate-600">Remove your testimony?</span>
                    <button type="button" onClick={() => void handleDelete(testimony.id)} disabled={busyAction === `${testimony.id}-delete`} className="inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-red-700 hover:bg-red-50">Confirm</button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDeleteId(testimony.id)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-slate-600 hover:bg-red-50 hover:text-red-700">
                    <Trash2 className="size-4" aria-hidden /> Delete your testimony
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 py-3">
                <button type="button" onClick={() => void handleReaction(testimony.id, "like")} disabled={busyAction === `${testimony.id}-reaction`} aria-label={`${testimony.reactions.mine === "like" ? "Remove like" : "Like"} this testimony`} aria-pressed={testimony.reactions.mine === "like"} className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm transition-colors ${testimony.reactions.mine === "like" ? "bg-orange-100 text-orange-800" : "text-slate-600 hover:bg-slate-100"}`}>
                  <ThumbsUp className="size-4" aria-hidden /> Like <span>{testimony.reactions.like}</span>
                </button>
                <button type="button" onClick={() => void handleReaction(testimony.id, "love")} disabled={busyAction === `${testimony.id}-reaction`} aria-label={`${testimony.reactions.mine === "love" ? "Remove love" : "Love"} this testimony`} aria-pressed={testimony.reactions.mine === "love"} className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm transition-colors ${testimony.reactions.mine === "love" ? "bg-rose-100 text-rose-800" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Heart className="size-4" aria-hidden /> Love <span>{testimony.reactions.love}</span>
                </button>
                <button type="button" onClick={() => setReplyingTo(replyingTo === testimony.id ? null : testimony.id)} aria-expanded={replyingTo === testimony.id} className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm text-slate-600 transition-colors hover:bg-slate-100">
                  <MessageCircle className="size-4" aria-hidden /> Reply <span>{testimony.replies.length}</span>
                </button>
              </div>

              {testimony.replies.length ? (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  {testimony.replies.map((reply) => (
                    <div key={reply.id} className="border-l-2 border-orange-200 pl-4">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{reply.message}</p>
                      <p className="mt-1 text-xs text-slate-500">{reply.authorName} · {new Date(reply.createdAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              {replyingTo === testimony.id ? (
                <form onSubmit={(event) => void handleReply(event, testimony.id)} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">Name to display (optional)</span>
                    <input value={replyNames[testimony.id] ?? ""} onChange={(event) => setReplyNames((current) => ({ ...current, [testimony.id]: event.target.value }))} maxLength={80} placeholder="A member" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">Your reply</span>
                    <textarea required minLength={2} maxLength={1200} rows={3} value={replyMessages[testimony.id] ?? ""} onChange={(event) => setReplyMessages((current) => ({ ...current, [testimony.id]: event.target.value }))} className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-200" />
                  </label>
                  <div className="flex items-center gap-3">
                    <button type="submit" disabled={busyAction === `${testimony.id}-reply`} className="inline-flex min-h-10 items-center gap-2 rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60">
                      <Send className="size-4" aria-hidden /> {busyAction === `${testimony.id}-reply` ? "Posting..." : "Post reply"}
                    </button>
                    <p className="text-xs text-slate-500">Replies are public.</p>
                  </div>
                </form>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}