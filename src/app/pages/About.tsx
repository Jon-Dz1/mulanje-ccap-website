import { Link } from "react-router";
import { useEffect, useState } from "react";
import { Heart, Target, Book } from "lucide-react";
import { useSiteSettings } from "../site";
import { Button } from "../components/ui/button";
import PageHeader from "../components/PageHeader";
import { PAGE_HEADER_IMAGES } from "../data/pageHeaderImages";
import { getAboutLeadership, LEADERSHIP_PREVIEW } from "../data/leadership";
import { apiUrl } from "@/lib/apiBase";

export default function About() {
  const SITE = useSiteSettings();
  const [leadershipPreview, setLeadershipPreview] = useState(LEADERSHIP_PREVIEW);
  const [pageCopy, setPageCopy] = useState<{ title: string; content: string } | null>(null);

  useEffect(() => {
    fetch(apiUrl("/api/public/leadership"))
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("leadership"))))
      .then((data: { items: typeof LEADERSHIP_PREVIEW }) => {
        if (data.items.length > 0) setLeadershipPreview(getAboutLeadership(data.items));
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    fetch(apiUrl("/api/public/pages/about")).then((response) => response.ok ? response.json() : Promise.reject(new Error("page"))).then(setPageCopy).catch(() => undefined);
  }, []);

  return (
    <div>
      <PageHeader
        title={`About ${SITE.shortName}`}
        subtitle="Our story, mission, and beliefs"
        imageUrl={PAGE_HEADER_IMAGES.about}
      />
      {pageCopy?.content ? <section className="bg-amber-50 py-8"><div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"><h2 className="text-2xl mb-3">{pageCopy.title}</h2><p className="whitespace-pre-wrap text-slate-700">{pageCopy.content}</p></div></section> : null}

      {/* Our Story */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-6 text-center">Our Story</h2>
          <div className="space-y-4 text-slate-700 text-lg">
            <p>
              <strong>{SITE.shortName}</strong> gathers as part of the{" "}
              <strong>Church of Central Africa Presbyterian</strong> (CCAP), serving {SITE.city} and the surrounding area.
              We are a Reformed congregation: the Word read, preached, and sung shapes our life together, and the sacraments
              are celebrated in obedience to Christ.
            </p>
            <p>
              Our parish walks alongside families, students, and neighbours with practical care, teaching, and prayer.
              We partner with the wider CCAP through presbytery and synod for training, mission, and diaconal support across Malawi.
            </p>
            <p>
              Today we continue in that calling: public worship each Lord&apos;s Day, pastoral care from the session and minister,
              and ministries that strengthen faith in the home, workplace, and community.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-lg shadow-sm">
              <Target className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-2xl mb-4">Our Mission</h3>
              <p className="text-slate-700">
                To proclaim Christ faithfully, disciple believers through Word and sacrament, and serve {SITE.city} with compassion—
                strengthening households, youth, and the vulnerable according to Scripture.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg shadow-sm">
              <Heart className="w-12 h-12 text-orange-700 mb-4" />
              <h3 className="text-2xl mb-4">Our Vision</h3>
              <p className="text-slate-700">
                To be a worshiping parish where people meet the living God, grow in holiness and unity, and bear witness—
                in word and deed—to the gospel of Jesus Christ in {SITE.country}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Statement of Faith */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <Book className="w-12 h-12 text-orange-700 mx-auto mb-4" />
            <h2 className="text-3xl mb-2">What We Believe</h2>
            <p className="text-slate-600">Our core beliefs and values</p>
          </div>
          <div className="space-y-6">
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">The Bible</h3>
              <p className="text-slate-700">
                We believe the Bible is the inspired and authoritative Word of God, our guide for faith and life.
              </p>
            </div>
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">God</h3>
              <p className="text-slate-700">
                We believe in one God, eternally existing in three persons: Father, Son, and Holy Spirit.
              </p>
            </div>
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">Jesus Christ</h3>
              <p className="text-slate-700">
                We believe Jesus Christ is the Son of God, who died for our sins and rose again, offering salvation to all who believe.
              </p>
            </div>
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">Salvation</h3>
              <p className="text-slate-700">
                We believe salvation is a gift of God's grace, received through faith in Jesus Christ, not by our own works.
              </p>
            </div>
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">The Church</h3>
              <p className="text-slate-700">
                We believe the church is the body of Christ, called to worship God, build community, and serve the world.
              </p>
            </div>
            <div className="border-l-4 border-orange-600 pl-6 py-2">
              <h3 className="text-xl mb-2">The Great Commission</h3>
              <p className="text-slate-700">
                We believe we are called to share the gospel with all people and make disciples of all nations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-4 text-center">Leadership and office-bearers</h2>
          <p className="text-center text-slate-600 max-w-2xl mx-auto mb-10">
            Under Christ the head of the church, {SITE.shortName} is served by its session, ruling elders, and diaconate.
            Names and photographs are published in the parish bulletin when the session agrees;
            for the most current list, contact the parish office.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 mb-10">
            {leadershipPreview.map((person) => (
              <article
                key={person.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-100 flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                  <img
                    src={person.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-semibold text-slate-900 mb-1">{person.name || person.title}</h3>
                  {person.name ? <p className="text-slate-500 text-sm mb-1">{person.title}</p> : null}
                  <p className="text-orange-700 text-sm font-medium mb-3">{person.position}</p>
                  <p className="text-slate-600 text-sm leading-relaxed flex-1">{person.bio}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="flex justify-center">
            <Button asChild size="lg" className="rounded-lg whitespace-normal text-center max-w-md">
              <Link to="/leadership">See additional leadership structures and roles</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
