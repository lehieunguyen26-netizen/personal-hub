'use client';
import React from 'react';
export default function AncientLandscapeBg() {
  return <div className="ancient-landscape" aria-hidden="true">
    <div className="landscape-sun"/>
    <div className="landscape-mist landscape-mist-one"/>
    <div className="landscape-mist landscape-mist-two"/>
    <svg className="landscape-ridges" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMax slice">
      <path d="M0 420 180 220 300 340 470 120 650 350 820 170 1010 360 1190 140 1390 330 1510 210 1600 300V620H0Z" fill="#9eafa3" opacity=".25"/>
      <path d="M0 480 220 310 390 420 600 230 770 430 990 260 1180 430 1370 250 1600 440V620H0Z" fill="#829a91" opacity=".22"/>
      <path d="M0 530 260 390 460 490 700 340 920 500 1160 350 1370 490 1600 390V620H0Z" fill="#6f8a7e" opacity=".17"/>
    </svg>
    <div className="landscape-birds birds-a">⌁　⌁　⌁</div><div className="landscape-birds birds-b">⌁　⌁</div>
    <div className="landscape-foreground"/>
  </div>;
}
