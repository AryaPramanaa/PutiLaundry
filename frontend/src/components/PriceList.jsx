import React, { useState, useEffect } from 'react';
import { DollarSign } from 'lucide-react';
import { layananAPI } from '../services/api';

export default function PriceList() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch services from API
    const fetchServices = async () => {
      try {
        const data = await layananAPI.getAll();
        // Handle different response formats
        if (Array.isArray(data)) {
          setServices(data);
        } else if (data && Array.isArray(data.data)) {
          setServices(data.data);
        } else if (data && Array.isArray(data.layanan)) {
          setServices(data.layanan);
        } else {
          setServices([]);
        }
      } catch (error) {
        console.error('Error fetching services:', error);
        setServices([]);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  return (
    <section id="price" className="py-20 bg-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-blue-900 mb-4">
            Price List
          </h2>
          <p className="text-xl text-gray-600">
            Affordable and transparent pricing for all services
          </p>
        </div>

        {loading ? (
          <div className="text-center">
            <p className="text-lg text-gray-600">Loading prices...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.length > 0 ? (
              services.map((service) => (
                <div
                  key={service._id || service.id}
                  className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-xl font-bold text-blue-900">
                      {service.nama_layanan || service.nama}
                    </h3>
                    <DollarSign className="text-cyan-500" size={24} />
                  </div>
                  <p className="text-gray-600 mb-4">
                    Unit: <span className="font-semibold">{service.satuan || 'kg'}</span>
                  </p>
                  <div className="border-t pt-4">
                    <p className="text-sm text-gray-600 mb-1">Price</p>
                    <p className="text-3xl font-bold text-cyan-500">
                      Rp {(service.harga || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center">
                <p className="text-lg text-gray-600">No services available</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-12 text-center">
          {/* <p className="text-gray-600 mb-4">
            Want to place an order? Get started now!
          </p> */}
          {/* <button className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-8 rounded-full transition transform hover:scale-105">
            ORDER NOW
          </button> */}
        </div>
      </div>
    </section>
  );
}
