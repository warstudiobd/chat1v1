import Link from "next/link";

const areas = [
  { href: "/catalog", title: "Catalog", text: "Gifts and store items, with animation upload and live preview." },
  { href: "/cms", title: "CMS", text: "Home tabs, banners, room tags, and category labels." },
  { href: "/reports", title: "Reports", text: "Review user reports. Dismiss, ban the account, or ban the device." },
  { href: "/bans", title: "Bans", text: "Create, review, and lift account and device bans." },
];

export default function Dashboard() {
  return (
    <div>
      <h1>Dashboard</h1>
      <div className="grid2">
        {areas.map((a) => (
          <Link key={a.href} href={a.href} className="card">
            <h2>{a.title}</h2>
            <p className="muted" style={{ margin: 0 }}>{a.text}</p>
          </Link>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 24 }}>
        Economy, user management, and agency and coin-seller tools are not built yet. Those need backend endpoints first.
      </p>
    </div>
  );
}
