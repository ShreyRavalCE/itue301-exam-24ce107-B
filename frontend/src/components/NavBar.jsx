import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        MediSlot
      </Link>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book">Book</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
        {token && (
          <button type="button" className="btn-link" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
