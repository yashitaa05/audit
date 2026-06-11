import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Mon', clicks: 4000, impressions: 2400 },
  { name: 'Tue', clicks: 3000, impressions: 1398 },
  { name: 'Wed', clicks: 2000, impressions: 9800 },
  { name: 'Thu', clicks: 2780, impressions: 3908 },
  { name: 'Fri', clicks: 1890, impressions: 4800 },
  { name: 'Sat', clicks: 2390, impressions: 3800 },
  { name: 'Sun', clicks: 3490, impressions: 4300 },
];

const Dashboard = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-secondary">Dashboard Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col justify-center items-center">
          <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Total Clicks</h3>
          <p className="text-4xl font-bold text-primary mt-2">19,550</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col justify-center items-center">
          <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Total Impressions</h3>
          <p className="text-4xl font-bold text-green-500 mt-2">30,406</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col justify-center items-center">
          <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">Avg. CTR</h3>
          <p className="text-4xl font-bold text-blue-500 mt-2">64.3%</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mt-8">
        <h3 className="text-xl font-bold text-secondary mb-6">Performance over time</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280'}} />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="impressions" fill="#1e293b" radius={[4, 4, 0, 0]} barSize={30} />
              <Bar dataKey="clicks" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={30} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
