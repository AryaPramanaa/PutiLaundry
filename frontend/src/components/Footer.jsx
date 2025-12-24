import React from 'react';
import { Phone, Mail, MapPin, Facebook, Instagram, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-blue-900 text-white py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-bold mb-4">
              <span>PUTI</span>
              <span className="text-cyan-500"> LAUNDRY</span>
            </h3>
            <p className="text-blue-200 text-sm">
              Professional laundry service for your daily comfort and confidence.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xl font-bold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-blue-200">
              <li><a href="#home" className="hover:text-cyan-400 transition">Home</a></li>
              <li><a href="#services" className="hover:text-cyan-400 transition">Services</a></li>
              <li><a href="#price" className="hover:text-cyan-400 transition">Price List</a></li>
              <li><a href="#about" className="hover:text-cyan-400 transition">About Us</a></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-xl font-bold mb-4">Services</h4>
            <ul className="space-y-2 text-blue-200">
              <li><a href="#" className="hover:text-cyan-400 transition">Washing</a></li>
              <li><a href="#" className="hover:text-cyan-400 transition">Drying</a></li>
              <li><a href="#" className="hover:text-cyan-400 transition">Ironing</a></li>
              <li><a href="#" className="hover:text-cyan-400 transition">Delivery</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xl font-bold mb-4">Contact Us</h4>
            <div className="space-y-3 text-blue-200">
              <div className="flex items-center gap-2">
                <Phone size={18} />
                <span>+62 812 3456 7890</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={18} />
                <span>info@putilaundry.com</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin size={18} className="mt-1 flex-shrink-0" />
                <span>Jl. Laundry No. 123, Kota</span>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-blue-800 py-8">
          {/* Social Media */}
          <div className="flex justify-center gap-6 mb-8">
            <a href="#" className="text-cyan-400 hover:text-cyan-300 transition">
              <Facebook size={24} />
            </a>
            <a href="#" className="text-cyan-400 hover:text-cyan-300 transition">
              <Instagram size={24} />
            </a>
            <a href="#" className="text-cyan-400 hover:text-cyan-300 transition">
              <Twitter size={24} />
            </a>
          </div>

          {/* Copyright */}
          <div className="text-center text-blue-300 text-sm">
            <p>&copy; 2024 Puti Laundry. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
