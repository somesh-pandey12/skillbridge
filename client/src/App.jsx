import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  Outlet,
} from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LandingPage from './pages/LandingPage';
import AuthCallback from './pages/AuthCallback';
import Workspace from './pages/Workspace';
import Progress from './pages/Progress';
import CoverLetter from './pages/CoverLetter';
function Protected() {
  return localStorage.getItem('token') ? (
    <Outlet />
  ) : (
    <Navigate replace to="/" />
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route element={<Protected />}>
          {['dashboard', 'jobs', 'interview', 'company/:name'].map((path) => (
            <Route key={path} path={'/' + path} element={<Workspace />} />
          ))}
          <Route path="/progress" element={<Progress />} />
          <Route path="/cover-letter" element={<CoverLetter />} />
        </Route>
        <Route path="*" element={<Navigate replace to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
