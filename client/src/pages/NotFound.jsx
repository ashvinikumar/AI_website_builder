import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="bg-gradient-to-r from-indigo-400 to-fuchsia-400 bg-clip-text text-7xl font-bold text-transparent">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-zinc-400">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link to="/" className="mt-8 rounded-xl bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200">
        Go home
      </Link>
    </div>
  );
}
