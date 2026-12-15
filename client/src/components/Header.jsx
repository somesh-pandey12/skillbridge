import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
export default function Header() {
  return (
    <header>
      <div>
        <Link className="brand" to="/dashboard">
          <img src="/favicon.svg" alt="" />
          SkillBridge AI
        </Link>
        <nav>
          <Link to="/progress">History</Link>
          <Link to="/cover-letter">Cover letter</Link>
          <button
            onClick={() => {
              localStorage.removeItem('token');
              location.replace('/');
            }}
            aria-label="Sign out"
          >
            <LogOut size={19} />
          </button>
        </nav>
      </div>
    </header>
  );
}
