import { Users, Baby, Music, Heart, Globe, BookOpen } from "lucide-react";
import { SITE } from "../site";

export default function Ministries() {
  const ministries = [
    {
      id: 1,
      name: "Youth Ministry",
      icon: Users,
      description: "Engaging students in grades 6-12 with relevant teaching, fun activities, and opportunities to grow in their faith.",
      details: "Weekly youth group meetings, retreats, mission trips, and leadership development.",
    },
    {
      id: 2,
      name: "Children's Ministry",
      icon: Baby,
      description: "Creating a safe, fun environment where children learn about God's love through age-appropriate lessons and activities.",
      details: "Sunday school, VBS, children's choir, and special events for kids.",
    },
    {
      id: 3,
      name: "Worship Ministry",
      icon: Music,
      description: "Leading the congregation in meaningful worship experiences through music, prayer, and creative arts.",
      details: "Choir, worship team, media team, and technical production.",
    },
    {
      id: 4,
      name: "Women's Ministry",
      icon: Heart,
      description: "Empowering women to grow spiritually and build authentic relationships through Bible studies and fellowship events.",
      details: "Weekly Bible studies, women's retreats, mentoring, and service projects.",
    },
    {
      id: 5,
      name: "Men's Ministry",
      icon: Users,
      description: "Challenging men to live out their faith boldly through discipleship, accountability, and service opportunities.",
      details: "Prayer breakfasts, men's groups, service projects, and outdoor adventures.",
    },
    {
      id: 6,
      name: "Outreach Ministry",
      icon: Globe,
      description: "Serving our local community and supporting global missions to share God's love with those in need.",
      details: "Food pantry, community service, mission partnerships, and evangelism.",
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">Ministries</h1>
          <p className="text-xl text-blue-100">Find your place to serve and grow</p>
        </div>
      </section>

      {/* Introduction */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-4">Get Involved</h2>
          <p className="text-lg text-slate-700">
            At {SITE.shortName}, we believe the Spirit distributes gifts among the congregation. Whether your strength is Scripture, music,
            teaching children, visiting the sick, or supporting regional mission, speak with your elder or parish minister about serving.
          </p>
        </div>
      </section>

      {/* Ministries Grid */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {ministries.map((ministry) => {
              const Icon = ministry.icon;
              return (
                <div key={ministry.id} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                  <Icon className="w-12 h-12 text-blue-600 mb-4" />
                  <h3 className="text-2xl mb-3">{ministry.name}</h3>
                  <p className="text-slate-700 mb-4">{ministry.description}</p>
                  <div className="border-t pt-4">
                    <p className="text-sm text-slate-600 mb-4">{ministry.details}</p>
                    <button className="text-blue-600 hover:text-blue-700">
                      Learn More →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Small Groups */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl mb-4">Small Groups</h2>
              <p className="text-lg text-slate-700 mb-6">
                Small groups are the heart of our church community. These gatherings provide a place to build meaningful relationships, study God's Word together, and support one another through life's journey.
              </p>
              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Bible study groups for all ages</span>
                </li>
                <li className="flex items-start gap-2">
                  <Users className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Life stage groups (singles, young families, seniors)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Heart className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Support and recovery groups</span>
                </li>
                <li className="flex items-start gap-2">
                  <Globe className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <span className="text-slate-700">Interest-based fellowship groups</span>
                </li>
              </ul>
              <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
                Find a Small Group
              </button>
            </div>
            <div className="bg-blue-50 p-8 rounded-lg">
              <h3 className="text-2xl mb-4">Join a Group Today</h3>
              <p className="text-slate-700 mb-6">
                Whether you're new to church or have been attending for years, small groups offer a place to belong, grow, and serve together.
              </p>
              <div className="space-y-4">
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Meeting Times</p>
                  <p className="text-slate-900">Various days and times throughout the week</p>
                </div>
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Locations</p>
                  <p className="text-slate-900">Church building and homes across the area</p>
                </div>
                <div className="bg-white p-4 rounded">
                  <p className="text-slate-600 text-sm mb-1">Group Size</p>
                  <p className="text-slate-900">8-12 people per group</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Volunteer CTA */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-4">Ready to Serve?</h2>
          <p className="text-xl text-blue-100 mb-8">
            Your gifts and talents can make a difference. Contact us to learn more about volunteer opportunities.
          </p>
          <button className="bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-blue-50 transition-colors">
            Contact Ministry Team
          </button>
        </div>
      </section>
    </div>
  );
}
