import React from 'react';
import { Droplet, Wind, Sparkles, Truck, Shirt } from 'lucide-react';

export default function Services() {
  const services = [
    {
      id: 1,
      icon: <Droplet className="w-12 h-12" />,
      title: 'Washing',
      description: 'Professional washing with premium detergent for your clothes care'
    },
    {
      id: 2,
      icon: <Wind className="w-12 h-12" />,
      title: 'Drying',
      description: 'Gentle drying process to maintain fabric quality and longevity'
    },
    {
      id: 3,
      icon: <Sparkles className="w-12 h-12" />,
      title: 'Ironing',
      description: 'Expert ironing service for perfectly pressed clothes'
    },
    {
      id: 4,
      icon: <Shirt className="w-12 h-12" />,
      title: 'Folding',
      description: 'Clothes are folded neatly and cleanly, making them easy to store and use'
    }
  ];

  return (
    <section id="services" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-blue-900 mb-4">
            Our Services
          </h2>
          <p className="text-xl text-gray-600">
            Complete laundry solutions for all your needs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {services.map((service) => (
            <div
              key={service.id}
              className="bg-blue-50 rounded-xl p-8 text-center hover:shadow-lg transition transform hover:scale-105"
            >
              <div className="flex justify-center mb-4 text-cyan-500">
                {service.icon}
              </div>
              <h3 className="text-xl font-bold text-blue-900 mb-3">
                {service.title}
              </h3>
              <p className="text-gray-600 text-sm">
                {service.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
