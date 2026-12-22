import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-black">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <Logo />
        <div className="flex gap-6 text-sm text-zinc-500">
          <Link to="/community" className="hover:text-white">Community</Link>
          <Link to="/pricing" className="hover:text-white">Pricing</Link>
          <Link to="/projects" className="hover:text-white">My Projects</Link>
        </div>
        <p className="text-sm text-zinc-600">© {new Date().getFullYear()} SiteBuilder AI. All rights reserved.</p>
      </div>
    </footer>
  );
}
