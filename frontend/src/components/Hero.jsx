import React from 'react';
import { ArrowRight } from 'lucide-react';
import washingMachine from '../assets/mesin cuci.png';
import clothesBasket from '../assets/keranjangreal.png';
import { useNavigate } from "react-router-dom";


export default function Hero() {
  const navigate = useNavigate();
  return (
    <section id="home" className="min-h-screen flex items-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pt-10 md:pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center py-12 md:py-10">
          {/* Left Content */}
          <div className="flex flex-col justify-center">
            <h1 className="text-5xl md:text-6xl font-bold text-blue-900 mb-4">
              Clean Clothes, <span className="text-cyan-500">Fresh Life</span>
            </h1>
            <p className="text-xl text-blue-800 mb-4">
              Professional laundry service for your daily comfort.
            </p>
            <p className="text-lg text-blue-700 mb-8">
              We provide reliable, high quality laundry care with a fresh touch from washing to delivery, 
              so you can enjoy more comfort and confidence every day.
            </p>
            <div>
              <button onClick={() => navigate("/login")} className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-8 rounded-full flex items-center gap-2 transition transform hover:scale-105">
                ORDER NOW
                {/* <ArrowRight size={20} /> */}
              </button>
            </div>
          </div>

          {/* Right Image */}
          <div className="flex justify-center items-end">
            <div className="relative w-full max-w-md">
              {/* Washing Machine Image */}
              <img 
                src={washingMachine} 
                alt="Washing Machine" 
                className="w-full h-auto drop-shadow-2xl rounded-lg"
              />
              
              {/* Basket Image Overlay */}
              <div className="absolute -bottom-6 -right-6">
                <img 
                  src={clothesBasket} 
                  alt="Clean Clothes Basket" 
                  className="w-48 h-auto drop-shadow-lg"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
