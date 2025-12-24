import React from 'react';
import { CheckCircle } from 'lucide-react';
import logo from '../assets/puti_laundry.jpg';


export default function About() {
  const features = [
    'Professional laundry staff with years of experience',
    'High-quality cleaning materials and equipment',
    'Fast and reliable service delivery',
    'Affordable pricing without compromising quality',
    '24/7 customer support',
    'Eco-friendly washing practices'
  ];

  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Left Image */}
          <div className="flex justify-center">
            <div className="bg-gradient-to-br from-blue-300 to-blue-400 rounded-3xl shadow-2xl w-full max-w-md h-80 flex items-center justify-center">
              <div className="text-center text-white">
                {/* <p className="text-6xl mb-4">🏪</p>
                <p className="text-2xl font-bold">Puti Laundry Store</p> */}
                <img src={logo} alt="Puti Laundry" className="w-full h-full rounded-3xl object-cover" />
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div>
            <h2 className="text-4xl md:text-5xl font-bold text-blue-900 mb-6">
              About Puti Laundry
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Since 2020, Puti Laundry has been committed to providing the best laundry services in the community. 
              With professional staff and modern equipment, we ensure your clothes are treated with care and attention.
            </p>

            <div className="space-y-4 mb-8">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3">
                  <CheckCircle className="text-cyan-500 flex-shrink-0" size={24} />
                  <span className="text-gray-700 font-medium">{feature}</span>
                </div>
              ))}
            </div>

            {/* <button className="bg-blue-900 hover:bg-blue-800 text-white font-bold py-3 px-8 rounded-full transition">
              Learn More
            </button> */}
          </div>
        </div>
      </div>
    </section>
  );
}
