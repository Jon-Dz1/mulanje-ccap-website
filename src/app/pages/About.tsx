import { Heart, Target, Book } from "lucide-react";
import { SITE } from "../site";

export default function About() {
  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">About {SITE.shortName}</h1>
          <p className="text-xl text-blue-100">Our story, mission, and beliefs</p>
        </div>
      </section>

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
              <Target className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-2xl mb-4">Our Mission</h3>
              <p className="text-slate-700">
                To proclaim Christ faithfully, disciple believers through Word and sacrament, and serve {SITE.city} with compassion—
                strengthening households, youth, and the vulnerable according to Scripture.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg shadow-sm">
              <Heart className="w-12 h-12 text-blue-600 mb-4" />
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
            <Book className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-3xl mb-2">What We Believe</h2>
            <p className="text-slate-600">Our core beliefs and values</p>
          </div>
          <div className="space-y-6">
            <div className="border-l-4 border-blue-600 pl-6 py-2">
              <h3 className="text-xl mb-2">The Bible</h3>
              <p className="text-slate-700">
                We believe the Bible is the inspired and authoritative Word of God, our guide for faith and life.
              </p>
            </div>
            <div className="border-l-4 border-blue-600 pl-6 py-2">
              <h3 className="text-xl mb-2">God</h3>
              <p className="text-slate-700">
                We believe in one God, eternally existing in three persons: Father, Son, and Holy Spirit.
              </p>
            </div>
            <div className="border-l-4 border-blue-600 pl-6 py-2">
              <h3 className="text-xl mb-2">Jesus Christ</h3>
              <p className="text-slate-700">
                We believe Jesus Christ is the Son of God, who died for our sins and rose again, offering salvation to all who believe.
              </p>
            </div>
            <div className="border-l-4 border-blue-600 pl-6 py-2">
              <h3 className="text-xl mb-2">Salvation</h3>
              <p className="text-slate-700">
                We believe salvation is a gift of God's grace, received through faith in Jesus Christ, not by our own works.
              </p>
            </div>
            <div className="border-l-4 border-blue-600 pl-6 py-2">
              <h3 className="text-xl mb-2">The Church</h3>
              <p className="text-slate-700">
                We believe the church is the body of Christ, called to worship God, build community, and serve the world.
              </p>
            </div>
            <div className="border-l-4 border-blue-600 pl-6 py-2">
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
            Under Christ the head of the church, {SITE.shortName} is led by a minister of Word and sacrament together with
            the session (ruling elders). Names and photographs are published in the parish bulletin when the session agrees;
            for the most current list, contact the parish office.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-lg shadow-sm text-center">
              <div className="w-24 h-24 bg-blue-200 rounded-full mx-auto mb-4" aria-hidden />
              <h3 className="text-xl mb-1">Parish minister</h3>
              <p className="text-blue-600 mb-2">Moderator of session</p>
              <p className="text-slate-600 text-sm">
                Preaching, pastoral care, and oversight of worship and teaching in line with CCAP order.
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm text-center">
              <div className="w-24 h-24 bg-blue-200 rounded-full mx-auto mb-4" aria-hidden />
              <h3 className="text-xl mb-1">Session (elders)</h3>
              <p className="text-blue-600 mb-2">Spiritual oversight</p>
              <p className="text-slate-600 text-sm">
                Shepherding members, discipline in love, and guiding the parish&apos;s mission locally.
              </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm text-center">
              <div className="w-24 h-24 bg-blue-200 rounded-full mx-auto mb-4" aria-hidden />
              <h3 className="text-xl mb-1">Diaconate &amp; treasurers</h3>
              <p className="text-blue-600 mb-2">Mercy and stewardship</p>
              <p className="text-slate-600 text-sm">
                Coordinating care for those in need and faithful administration of the Lord&apos;s gifts.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
