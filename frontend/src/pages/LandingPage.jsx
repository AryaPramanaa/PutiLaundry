import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Services from '../components/Services';
import PriceList from '../components/PriceList';
import About from '../components/About';
import Footer from '../components/Footer';

export default function LandingPage() {
  return (
    <div className="bg-gradient-to-br from-[#b3e5fc] via-[#81d4fa] to-[#4fc3f7]">
      <Navbar />
      <Hero />
      <Services />
      <PriceList />
      <About />
      <Footer />
    </div>
  );
}
