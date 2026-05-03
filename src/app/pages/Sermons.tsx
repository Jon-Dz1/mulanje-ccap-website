import { Play, Calendar, User } from "lucide-react";

export default function Sermons() {
  const sermons = [
    {
      id: 1,
      title: "Walking in Faith",
      pastor: "Parish minister",
      date: "April 27, 2026",
      series: "Living Faith",
      description: "Exploring what it means to trust God in every season of life.",
    },
    {
      id: 2,
      title: "The Power of Prayer",
      pastor: "Visiting preacher",
      date: "April 20, 2026",
      series: "Spiritual Foundations",
      description: "Understanding how prayer transforms our relationship with God.",
    },
    {
      id: 3,
      title: "Love Your Neighbor",
      pastor: "Parish minister",
      date: "April 13, 2026",
      series: "Living Faith",
      description: "Practical ways to show Christ's love in our daily lives.",
    },
    {
      id: 4,
      title: "Finding Hope in Hard Times",
      pastor: "Visiting preacher",
      date: "April 6, 2026",
      series: "Spiritual Foundations",
      description: "How God's promises anchor us during difficult circumstances.",
    },
    {
      id: 5,
      title: "The Joy of Worship",
      pastor: "Parish minister",
      date: "March 30, 2026",
      series: "Living Faith",
      description: "Discovering the purpose and power of heartfelt worship.",
    },
    {
      id: 6,
      title: "Grace Upon Grace",
      pastor: "Visiting preacher",
      date: "March 23, 2026",
      series: "Spiritual Foundations",
      description: "Experiencing the abundant grace God offers to all believers.",
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">Sermons</h1>
          <p className="text-xl text-blue-100">Listen to recent messages and teachings</p>
        </div>
      </section>

      {/* Latest Sermon */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-lg">
            <div className="flex items-center gap-2 text-blue-600 mb-4">
              <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm">Latest Message</span>
            </div>
            <h2 className="text-3xl mb-3">Walking in Faith</h2>
            <div className="flex flex-wrap gap-4 text-slate-700 mb-4">
              <div className="flex items-center gap-2">
                <User size={18} />
                <span>Parish minister</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar size={18} />
                <span>April 27, 2026</span>
              </div>
            </div>
            <p className="text-slate-700 mb-6">
              Exploring what it means to trust God in every season of life. This powerful message examines biblical examples of faith and how we can apply these principles today.
            </p>
            <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2">
              <Play size={20} />
              Listen Now
            </button>
          </div>
        </div>
      </section>

      {/* Sermon Archive */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">Recent Messages</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sermons.slice(1).map((sermon) => (
              <div key={sermon.id} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="mb-3">
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">{sermon.series}</span>
                </div>
                <h3 className="text-xl mb-2">{sermon.title}</h3>
                <div className="flex flex-col gap-2 text-sm text-slate-600 mb-3">
                  <div className="flex items-center gap-2">
                    <User size={16} />
                    <span>{sermon.pastor}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} />
                    <span>{sermon.date}</span>
                  </div>
                </div>
                <p className="text-slate-700 text-sm mb-4">{sermon.description}</p>
                <button className="text-blue-600 hover:text-blue-700 inline-flex items-center gap-2">
                  <Play size={18} />
                  Listen
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sermon Series */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">Current Series</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-blue-50 p-8 rounded-lg">
              <h3 className="text-2xl mb-3">Living Faith</h3>
              <p className="text-slate-700 mb-4">
                A sermon series exploring what it means to live out our faith in practical, everyday ways. Join us as we discover how to make our faith active and vibrant.
              </p>
              <p className="text-sm text-slate-600">6-week series • Currently in progress</p>
            </div>
            <div className="bg-slate-100 p-8 rounded-lg">
              <h3 className="text-2xl mb-3">Spiritual Foundations</h3>
              <p className="text-slate-700 mb-4">
                Building strong spiritual foundations through prayer, worship, and the study of God's Word. Essential teachings for every believer's journey.
              </p>
              <p className="text-sm text-slate-600">8-week series • Currently in progress</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
