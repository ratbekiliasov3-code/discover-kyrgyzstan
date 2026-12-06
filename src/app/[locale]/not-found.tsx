import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap band"><div className="guard">
      <h1 className="page-h">404</h1>
      <p className="lead mute">Page not found · Страница не найдена</p>
      <Link className="btn" href="/en">Discover Kyrgyzstan</Link>
    </div></div>
  );
}
