import React from "react";
import Hero from "../components/Hero";
import Features from "../components/Features";
import AcademySection from "../components/AcademySection";
import WhatWeDo from "../components/WhatWeDo";
import JoinTheCommunity from "../components/JoinTheCommunity";
import Footer from "../components/Footer";
import "../styles/Home.css";
import "../styles/HomeMobile.css";

const Home = () => {
  return (
    <>
      <div className="home-page-flow">
        <div className="home-page-content">
          <Hero />
          <Features />
          <AcademySection />
          <WhatWeDo />
          <JoinTheCommunity />
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Home;
