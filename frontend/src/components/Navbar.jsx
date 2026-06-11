import { Link, useNavigate } from 'react-router-dom';
import { Activity, Globe, LogOut } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
    window.location.reload();
  };

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Activity className="h-8 w-8 text-primary" />
              <span className="font-bold text-xl text-secondary">SEO Insight Console</span>
            </Link>
            <div className="ml-10 flex items-baseline space-x-4">
              <Link to="/" className="text-gray-600 hover:text-primary px-3 py-2 rounded-md font-medium transition-colors duration-200">
                Dashboard
              </Link>
              <Link to="/websites" className="text-gray-600 hover:text-primary px-3 py-2 rounded-md font-medium transition-colors duration-200 flex items-center space-x-1">
                <Globe className="h-4 w-4" /> <span>Websites</span>
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-gray-600 font-medium">Welcome, {user?.name}</span>
            <button 
              onClick={handleLogout}
              className="flex items-center space-x-1 text-gray-500 hover:text-red-500 transition-colors duration-200"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
