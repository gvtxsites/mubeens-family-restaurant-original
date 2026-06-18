import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { translations } from '../translation';
import { Language, MenuItem } from '../types';
import AudioButton from './AudioButton';
import MubeensLogo from './MubeensLogo';
import { BookOpen, ChevronLeft, ChevronRight, Bookmark } from 'lucide-react';

interface BookPageProps {
  language: Language;
  menuItems: MenuItem[];
}

export default function BookPage({ language, menuItems }: BookPageProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const t = translations[language];

  // Group items by category to construct elegant book pages
  const categories = Array.from(new Set(menuItems.map(item => item.category)));
  
  // Arrange menu items in pairs per page for optimal book layout
  const itemsPerPage = 2;
  const pages: { category: string; items: MenuItem[] }[] = [];

  categories.forEach(cat => {
    const catItems = menuItems.filter(item => item.category === cat);
    for (let i = 0; i < catItems.length; i += itemsPerPage) {
      pages.push({
        category: cat,
        items: catItems.slice(i, i + itemsPerPage),
      });
    }
  });

  const totalPages = pages.length;

  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      
      {/* Book Cover and Body Layout */}
      <div 
        id="menu-book-frame"
        className="relative w-full aspect-[4/3] max-w-3xl bg-[#4A0A12] border-8 border-[#D4A017] rounded-2xl shadow-2xl overflow-hidden p-3 md:p-6 flex flex-col justify-between"
        style={{
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), inset 0 0 100px rgba(0,0,0,0.5)'
        }}
      >
        {/* Decorative corner brackets for luxury feel */}
        <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-[#D4A017] opacity-60"></div>
        <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-[#D4A017] opacity-60"></div>
        <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-[#D4A017] opacity-60"></div>
        <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-[#D4A017] opacity-60"></div>

        {/* Center Spine Shadow to resemble a bound book */}
        <div className="absolute left-1/2 top-0 bottom-0 w-8 -ml-4 bg-gradient-to-r from-black/40 via-transparent to-black/40 z-10"></div>
        
        {/* Book Header info */}
        <div className="flex justify-between items-center px-4 z-20 border-b border-[#D4A017]/20 pb-2">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-[#D4A017]" />
            <span className="text-[#D4A017] uppercase tracking-widest text-xs font-semibold">{t.menuTitle}</span>
          </div>
          <span className="text-[#D4A017]/70 text-xs font-mono">Mubeen&apos;s Royal Cuisine</span>
        </div>

        {/* Dynamic Pages Area with folding transitions */}
        <div className="flex-1 relative flex mt-4 overflow-hidden z-20">
          <AnimatePresence mode="wait">
            {totalPages === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full flex flex-col items-center justify-center text-center p-8"
              >
                <p className="text-white/60">No menu items available now. Check back soon!</p>
              </motion.div>
            ) : (
              <motion.div
                key={currentPage}
                initial={{ rotateY: 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: -90, opacity: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                style={{ transformOrigin: "center left" }}
                className="w-full grid grid-cols-2 gap-4 md:gap-8 h-full"
              >
                {/* LEFT PAGE - Category Intro & Item 1 */}
                <div className="flex flex-col justify-between pr-2 border-r border-[#D4A017]/10 h-full">
                  <div>
                    <div className="flex items-center space-x-2 mb-4">
                      <Bookmark className="w-4 h-4 text-[#D4A017]" />
                      <span className="text-[#D4A017] uppercase text-xs tracking-wider font-semibold font-serif">
                        {pages[currentPage].category}
                      </span>
                    </div>

                    {pages[currentPage].items[0] && (
                      <div className="group flex flex-col space-y-2">
                        {/* Elegant Item card structure */}
                        <div className="flex justify-between items-baseline border-b border-white/5 pb-1">
                          <h3 className="text-white font-serif font-bold text-sm md:text-base group-hover:text-[#D4A017] transition-colors">
                            {pages[currentPage].items[0].name[language]}
                          </h3>
                        </div>
                        <span className="text-[#D4A017] font-bold font-mono text-xs md:text-sm whitespace-nowrap">
                          {pages[currentPage].items[0].price.toLocaleString()} UZS
                        </span>
                        <p className="text-white/70 italic text-xs leading-relaxed">
                          {pages[currentPage].items[0].description[language]}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="text-[#D4A017]/40 text-xs font-mono">{t.pageNumber} {currentPage * 2 + 1}</div>
                </div>

                {/* RIGHT PAGE - Item 2 & General Brand decoration */}
                <div className="flex flex-col justify-between pl-2 h-full">
                  <div>
                    <div className="h-6 mb-4"></div> {/* spacer matching left category bookmark */}

                    {pages[currentPage].items[1] ? (
                      <div className="group flex flex-col space-y-2">
                        <div className="flex justify-between items-baseline border-b border-white/5 pb-1">
                          <h3 className="text-white font-serif font-bold text-sm md:text-base group-hover:text-[#D4A017] transition-colors">
                            {pages[currentPage].items[1].name[language]}
                          </h3>
                        </div>
                        <span className="text-[#D4A017] font-bold font-mono text-xs md:text-sm whitespace-nowrap">
                          {pages[currentPage].items[1].price.toLocaleString()} UZS
                        </span>
                        <p className="text-white/70 italic text-xs leading-relaxed">
                          {pages[currentPage].items[1].description[language]}
                        </p>
                      </div>
                    ) : (
                      // Logo fill details for empty slots
                      <div className="flex flex-col items-center justify-center pt-8 opacity-25">
                        <MubeensLogo size="sm" showText={false} />
                        <p className="text-white font-serif italic text-xs mt-2">Mubeen&apos;s Royal Quality</p>
                      </div>
                    )}
                  </div>

                  <div className="text-right text-[#D4A017]/40 text-xs font-mono">{t.pageNumber} {currentPage * 2 + 2}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Page Control Navigators at bottom of the book */}
        <div className="flex justify-between items-center mt-3 border-t border-[#D4A017]/20 pt-2 z-20">
          <AudioButton
            variant="none"
            onClick={handlePrevPage}
            disabled={currentPage === 0}
            className="flex items-center space-x-1 py-1 text-[#D4A017] hover:text-[#E5B52C] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-xs uppercase tracking-wider font-mono">{t.prevPage}</span>
          </AudioButton>

          <span className="hidden md:inline text-white/50 text-[10px] font-mono tracking-widest uppercase">
            {t.turnPage} for Royal Flavours
          </span>

          <AudioButton
            variant="none"
            onClick={handleNextPage}
            disabled={currentPage >= totalPages - 1}
            className="flex items-center space-x-1 py-1 text-[#D4A017] hover:text-[#E5B52C] disabled:opacity-30 cursor-pointer"
          >
            <span className="text-xs uppercase tracking-wider font-mono">{t.nextPage}</span>
            <ChevronRight className="w-4 h-4" />
          </AudioButton>
        </div>
      </div>
    </div>
  );
}
