import React from 'react';
import './HBRLogo.css';

const HBRLogo: React.FC = () => {
  return (
    <div className="hbr-logo">
      <svg width="210" height="100%" viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#000000" strokeWidth="10">
        <path d="M10,10 H190 V140 C190,200 100,240 100,240 C100,240 10,200 10,140 Z"></path>
      </svg>
    </div>
  );
};

export default HBRLogo;