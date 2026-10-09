import { ArrowRight, Accessibility } from "lucide-react";
import { Link } from "react-router";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function Programmes() {
  return (
    <div>
      <PageHeader
        title="Programmes"
        subtitle="Practical initiatives that strengthen opportunity, participation, and community wellbeing."
        imageUrl={PAGE_HEADER_IMAGES.ministries}
      />
      <section className="bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <article className="flex flex-col gap-5 border-b border-orange-100 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <Accessibility className="mt-1 size-7 shrink-0 text-orange-700" aria-hidden />
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Disability-Inclusive Livelihoods Programme</h2>
                <p className="mt-2 max-w-2xl leading-relaxed text-slate-700">Faith, accessible learning, savings groups, and small business support with Deaf and visually impaired adults in Mulanje.</p>
              </div>
            </div>
            <Link to="/programmes/disability-inclusive-livelihoods" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-orange-700 hover:text-orange-900">
              Meet the Programme <ArrowRight className="size-4" aria-hidden />
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
}