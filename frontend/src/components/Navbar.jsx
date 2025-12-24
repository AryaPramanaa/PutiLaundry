import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <nav className="pt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <a href="/" className="flex items-center gap-2">
              <span className="text-2xl font-bold text-blue-900">PUTI</span>
              <span className="text-2xl font-bold text-cyan-500">LAUNDRY</span>
            </a>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#home" className="text-blue-900 hover:text-cyan-500 font-semibold transition">
              HOME
            </a>
            <a href="#services" className="text-blue-900 hover:text-cyan-500 font-semibold transition">
              SERVICES
            </a>
            <a href="#price" className="text-blue-900 hover:text-cyan-500 font-semibold transition">
              PRICE LIST
            </a>
            <a href="#about" className="text-blue-900 hover:text-cyan-500 font-semibold transition">
              ABOUT US
            </a>
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <a href="/login" className="px-6 py-2 bg-blue-900 text-white rounded-full font-semibold hover:bg-blue-800 transition">
              LOGIN
            </a>
            <a href="/register" className="px-6 py-2 bg-cyan-500 text-white rounded-full font-semibold hover:bg-cyan-600 transition">
              REGISTER
            </a>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={toggleMenu} className="text-blue-900">
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pb-4">
            <a href="#home" className="block py-2 text-blue-900 hover:text-cyan-500 font-semibold">
              HOME
            </a>
            <a href="#services" className="block py-2 text-blue-900 hover:text-cyan-500 font-semibold">
              SERVICES
            </a>
            <a href="#price" className="block py-2 text-blue-900 hover:text-cyan-500 font-semibold">
              PRICE LIST
            </a>
            <a href="#about" className="block py-2 text-blue-900 hover:text-cyan-500 font-semibold">
              ABOUT US
            </a>
            <div className="pt-4 flex gap-4">
              <a href="/login" className="px-4 py-2 bg-blue-900 text-white rounded-full font-semibold hover:bg-blue-800 transition w-full text-center">
                LOGIN
              </a>
              <a href="/register" className="px-4 py-2 bg-cyan-500 text-white rounded-full font-semibold hover:bg-cyan-600 transition w-full text-center">
                REGISTER
              </a>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
