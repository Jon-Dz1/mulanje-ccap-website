import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";

export default function ContactLeader() {
  return (
    <div>
      <PageHeader
        title="Contact a Leader"
        subtitle="For leadership enquiries, please contact the parish office."
        imageUrl={PAGE_HEADER_IMAGES.leadership}
      />
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-6 leading-relaxed text-slate-600">
            The parish office can direct your message to the appropriate leader.
          </p>
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-orange-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-800"
          >
            Contact the parish office <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
