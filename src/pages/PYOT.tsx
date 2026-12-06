import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Button, Input, Textarea, Select } from "../components/ui";
import { SITE, mailtoHref, whatsappHref } from "../lib/site";

const STEPS = [
  { n: "1", title: "Tell us the idea", body: "A photo, sketch, model link, or a few sentences is enough to start." },
  { n: "2", title: "Get a clear quote", body: "We reply with material options, look, price, and timing — before anything is made." },
  { n: "3", title: "You approve", body: "Nothing custom goes on the printer until you say yes to the look and the price." },
  { n: "4", title: "We print & ship", body: "Printed to order, finished with care, and sent COD across India." },
];

const IDEAS = [
  { title: "A shop piece, remixed", body: "Change colour, size, or add a name to something you already like." },
  { title: "A gift with a story", body: "A character, keyring, or desk object built around one person." },
  { title: "Your own model", body: "STL, OBJ, STEP, or a Drive / WeTransfer link — we’ll check printability." },
];

const WA = whatsappHref("Hi Toying Idea — I want to start a custom order.");

export default function PYOT() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    fileLinks: "",
    fileNames: "",
    material: "PLA",
    finish: "Matte",
    color: "",
    quantity: "1",
    message: "",
  });
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.email) {
      setError("Please add your name and email.");
      return;
    }
    if (!form.message.trim() && !form.fileLinks.trim() && !form.fileNames.trim()) {
      setError("Add a short description, a file link, or attach a file name so we know what to quote.");
      return;
    }
    setSubmitting(true);
    try {
      await api.inquiries.create({
        type: "pyot",
        name: form.name,
        email: form.email,
        phone: form.phone,
        message: form.message,
        details: {
          fileLinks: form.fileLinks,
          fileNames: form.fileNames,
          material: form.material,
          finish: form.finish,
          color: form.color,
          quantity: form.quantity,
        },
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToForm = () => {
    document.getElementById("custom-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="pb-20">
      <section className="border-b border-line bg-wash-clay">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 md:px-8 md:py-24">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-clay-deep">Custom orders</p>
          <h1 className="mt-4 max-w-3xl font-card text-[2.5rem] font-semibold leading-[0.95] tracking-tightish text-ink sm:text-5xl md:text-6xl">
            Bring the idea. We’ll print it.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            From a colour tweak to a full custom piece — we quote first, you approve, then we print and ship cash on delivery.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button type="button" onClick={scrollToForm} size="lg">
              Request a quote
            </Button>
            {WA ? (
              <a
                href={WA}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white hover:brightness-95"
              >
                Chat on WhatsApp
              </a>
            ) : (
              <a
                href={mailtoHref("Custom order enquiry")}
                className="inline-flex items-center justify-center rounded-full border border-line bg-ink/5 px-6 py-3 text-sm font-semibold text-ink hover:border-clay/40"
              >
                Email {SITE.email}
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="bg-wash-gold">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-5 md:px-8 md:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-clay-deep">How it works</p>
          <h2 className="mt-3 font-card text-3xl font-semibold tracking-tightish text-ink sm:text-4xl">
            Four steps. No surprises.
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-3xl border border-line bg-elevated p-5">
                <span className="inline-grid h-9 w-9 place-items-center rounded-full bg-clay text-sm font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-5 md:px-8 md:py-16">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-deep">What people ask for</p>
        <h2 className="mt-3 font-card text-3xl font-semibold tracking-tightish text-ink sm:text-4xl">
          Good starting points.
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {IDEAS.map((idea) => (
            <div key={idea.title} className="rounded-3xl border border-line bg-elevated p-6">
              <h3 className="font-display text-xl font-semibold text-ink">{idea.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{idea.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="custom-form" className="scroll-mt-24 bg-wash-teal">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-5 md:px-8 md:py-16">
          <div className="overflow-hidden rounded-3xl border border-clay/30 bg-elevated shadow-[0_16px_48px_rgba(255,107,33,0.1)]">
            {done ? (
              <div className="px-6 py-14 text-center sm:px-10">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-teal/15 text-teal">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold text-ink">Request received</h3>
                <p className="mx-auto mt-2 max-w-md text-muted">
                  We’ll review what you sent and reply with a quote within 1–2 business days. Nothing prints until you approve.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button to="/shop">Browse the shop</Button>
                  <Button to="/track" variant="secondary">
                    Track an order
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="border-b border-line bg-ink/5 px-5 py-5 sm:px-8">
                  <h2 className="font-display text-2xl font-bold text-ink">Request a quote</h2>
                  <p className="mt-1 text-sm text-muted">Takes a couple of minutes. We’ll email you back.</p>
                </div>

                <div className="space-y-8 px-5 py-6 sm:px-8 sm:py-8">
                  <fieldset className="space-y-4">
                    <legend className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">Your contact</legend>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input label="Name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
                      <Input
                        label="Email"
                        type="email"
                        value={form.email}
                        onChange={(e) => set("email", e.target.value)}
                        required
                      />
                    </div>
                    <Input
                      label="Phone (optional, but helpful)"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      placeholder="10-digit Indian number"
                    />
                  </fieldset>

                  <fieldset className="space-y-4">
                    <legend className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">The idea</legend>
                    <Textarea
                      label="Describe what you want"
                      rows={4}
                      placeholder="e.g. Same figurine as in the shop, but blue silk finish, with the name Aria on the base…"
                      value={form.message}
                      onChange={(e) => set("message", e.target.value)}
                    />
                    <Input
                      label="File link (Drive / WeTransfer / Dropbox)"
                      placeholder="https://…"
                      value={form.fileLinks}
                      onChange={(e) => set("fileLinks", e.target.value)}
                    />
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-muted">
                        Or choose files (we’ll ask you to send them by email)
                      </span>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-ink/5 px-4 py-6 text-center hover:border-clay/40">
                        <span className="text-sm font-semibold text-ink">Add STL, OBJ, STEP, 3MF, ZIP, or images</span>
                        <span className="mt-1 text-xs text-muted">File names only for now</span>
                        <input
                          type="file"
                          multiple
                          accept=".stl,.obj,.step,.stp,.3mf,.zip,image/*"
                          className="sr-only"
                          onChange={(e) =>
                            set("fileNames", Array.from(e.target.files || []).map((f) => f.name).join(", "))
                          }
                        />
                      </label>
                      {form.fileNames ? <p className="mt-2 text-xs text-muted">{form.fileNames}</p> : null}
                    </label>
                  </fieldset>

                  <fieldset className="space-y-4">
                    <legend className="text-[11px] font-bold uppercase tracking-[0.16em] text-clay-deep">
                      Preferences (optional)
                    </legend>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Select label="Material" value={form.material} onChange={(e) => set("material", e.target.value)}>
                        {["PLA", "PLA+", "PETG", "ABS", "Resin", "TPU (flexible)", "Not sure"].map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </Select>
                      <Select label="Finish" value={form.finish} onChange={(e) => set("finish", e.target.value)}>
                        {["Matte", "Silk", "Glossy", "Metallic", "Hand-painted", "Not sure"].map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </Select>
                      <Input
                        label="Quantity"
                        type="number"
                        min={1}
                        value={form.quantity}
                        onChange={(e) => set("quantity", e.target.value)}
                      />
                    </div>
                    <Input
                      label="Preferred colour(s)"
                      placeholder="e.g. coral orange, soft teal"
                      value={form.color}
                      onChange={(e) => set("color", e.target.value)}
                    />
                  </fieldset>

                  {error ? <p className="rounded-xl bg-clay/10 px-4 py-3 text-sm text-clay-deep">{error}</p> : null}

                  <Button size="lg" className="w-full" disabled={submitting}>
                    {submitting ? "Sending…" : "Send quote request"}
                  </Button>
                  <p className="text-center text-xs leading-relaxed text-muted">
                    Prefer email?{" "}
                    <a href={mailtoHref("Custom order enquiry")} className="font-semibold text-ink underline hover:text-clay">
                      {SITE.email}
                    </a>
                    {" · "}
                    <Link to="/contact" className="font-semibold text-ink underline hover:text-clay">
                      Contact page
                    </Link>
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
