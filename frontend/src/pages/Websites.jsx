import { useState, useEffect } from 'react';
import { PlusCircle, Globe, CheckCircle, XCircle } from 'lucide-react';
import api from '../services/api';

const Websites = () => {
  const [websites, setWebsites] = useState([]);
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchWebsites = async () => {
    try {
      const { data } = await api.get('/websites');
      setWebsites(data);
    } catch (error) {
      console.error('Error fetching websites:', error);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadWebsites = async () => {
      try {
        const { data } = await api.get('/websites');
        if (!ignore) {
          setWebsites(data);
        }
      } catch (error) {
        console.error('Error fetching websites:', error);
      }
    };

    loadWebsites();

    return () => {
      ignore = true;
    };
  }, []);

  const handleAddWebsite = async (e) => {
    e.preventDefault();
    if (!domain) return;
    setLoading(true);
    try {
      await api.post('/websites', { domain });
      setDomain('');
      fetchWebsites();
    } catch (error) {
      console.error('Error adding website:', error);
      alert(error.response?.data?.message || 'Error adding website');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id) => {
    try {
      await api.post(`/websites/${id}/verify`);
      fetchWebsites();
    } catch (error) {
      console.error('Error verifying website:', error);
      alert(error.response?.data?.message || 'Error verifying website');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-secondary">Manage Websites</h1>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold mb-4">Add a new property</h3>
        <form onSubmit={handleAddWebsite} className="flex gap-4">
          <input 
            type="text" 
            placeholder="e.g., mywebsite.com" 
            className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring focus:ring-primary focus:ring-opacity-50 p-2 border"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
          <button 
            type="submit" 
            disabled={loading}
            className="bg-primary text-white py-2 px-6 rounded-md hover:bg-indigo-700 transition duration-300 font-semibold shadow-md flex items-center space-x-2"
          >
            <PlusCircle className="h-5 w-5" />
            <span>Add Property</span>
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {websites.map(site => (
          <div key={site._id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center space-x-4">
              <div className="bg-blue-50 p-3 rounded-full">
                <Globe className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h4 className="text-xl font-semibold text-secondary">{site.domain}</h4>
                <p className="text-sm text-gray-500">
                  Last Crawled: {site.lastCrawledAt ? site.lastCrawledAt : 'Never'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {site.isVerified ? (
                <span className="flex items-center space-x-1 text-green-600 bg-green-50 px-3 py-1 rounded-full text-sm font-medium">
                  <CheckCircle className="h-4 w-4" />
                  <span>Verified</span>
                </span>
              ) : (
                <span className="flex items-center space-x-1 text-red-600 bg-red-50 px-3 py-1 rounded-full text-sm font-medium">
                  <XCircle className="h-4 w-4" />
                  <span>Unverified</span>
                </span>
              )}
              {!site.isVerified && (
                <button 
                  onClick={() => handleVerify(site._id)}
                  className="text-sm font-medium text-white hover:bg-green-700 bg-green-600 px-4 py-2 rounded-md transition-colors"
                >
                  Verify
                </button>
              )}
              <button className="text-sm font-medium text-primary hover:text-indigo-800 bg-indigo-50 px-4 py-2 rounded-md transition-colors">
                Manage
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Websites;
