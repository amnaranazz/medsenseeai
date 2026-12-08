import React, { useEffect, useState } from 'react';
import MedicineDemandChart from '../../components/analytics/MedicineDemandChart';
import api from '../../services/api';

// Unit demand is operational; financial sales reports remain admin-only.
export default function OperationalSales() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get('/analytics/top-medicines?days=30&limit=10')
      .then(({ data }) => { if (active) setProducts(data.data || []); })
      .catch(() => { if (active) setError('Medicine demand is currently unavailable.'); });
    return () => { active = false; };
  }, []);
  return <section><h1>Medicine Demand</h1><p>Last 30 days, ranked by units sold.</p>
    {error ? <p role="alert">{error}</p> : products === null ? <p>Loading...</p> : <MedicineDemandChart data={products} />}
  </section>;
}
