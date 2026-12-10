'use client';

import React from 'react';
import clsx from 'clsx';
import { ExternalLink } from 'lucide-react';

export interface PlatformBadgeStore {
  availableOnZomato?: boolean;
  zomatoLink?: string;
  availableOnSwiggy?: boolean;
  swiggyLink?: string;
  availableOnOwnlly?: boolean;
  ownllyLink?: string;
  availableOnPluxee?: boolean;
}

interface PlatformBadgesProps {
  store: PlatformBadgeStore;
  size?: 'sm' | 'md';
  className?: string;
}

export function PlatformBadges({ store, size = 'md', className }: PlatformBadgesProps) {
  const pillBase = clsx(
    'inline-flex items-center justify-center gap-1.5 rounded-full font-extrabold shadow-sm transition active:scale-95',
    size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-1.5 text-xs'
  );
  const logoHeight = size === 'sm' ? 'h-3.5 w-auto object-contain block' : 'h-4 w-auto object-contain block';

  return (
    <div className={clsx('flex flex-wrap items-center justify-center gap-2', className)}>
      {store.availableOnZomato &&
        (store.zomatoLink ? (
          <a
            href={store.zomatoLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order on Zomato"
            className={clsx(pillBase, 'bg-[#E23744] hover:bg-[#c82b37] text-white')}
          >
            <img src="/logos/zomato.svg" alt="Zomato" className={logoHeight} />
            <ExternalLink size={11} className="opacity-90" />
          </a>
        ) : (
          <span className={clsx(pillBase, 'bg-[#E23744] text-white')}>
            <img src="/logos/zomato.svg" alt="Zomato" className={logoHeight} />
          </span>
        ))}

      {store.availableOnSwiggy &&
        (store.swiggyLink ? (
          <a
            href={store.swiggyLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order on Swiggy"
            className={clsx(pillBase, 'bg-[#FC8019] hover:bg-[#e56d0b] text-white')}
          >
            <img src="/logos/swiggy.svg" alt="Swiggy" className={logoHeight} />
            <ExternalLink size={11} className="opacity-90" />
          </a>
        ) : (
          <span className={clsx(pillBase, 'bg-[#FC8019] text-white')}>
            <img src="/logos/swiggy.svg" alt="Swiggy" className={logoHeight} />
          </span>
        ))}

      {store.availableOnOwnlly &&
        (store.ownllyLink ? (
          <a
            href={store.ownllyLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order on Ownly"
            className={clsx(pillBase, 'bg-[#EC176C] hover:bg-[#d1115e] text-white')}
          >
            <img src="/logos/ownly.svg" alt="Ownly" className={logoHeight} />
            <ExternalLink size={11} className="opacity-90" />
          </a>
        ) : (
          <span className={clsx(pillBase, 'bg-[#EC176C] text-white')}>
            <img src="/logos/ownly.svg" alt="Ownly" className={logoHeight} />
          </span>
        ))}

      {store.availableOnPluxee && (
        <span
          className={clsx(
            pillBase,
            'bg-[#221C35] border border-[#00EB5E]/70 text-[#00EB5E]'
          )}
        >
          <img src="/logos/pluxee.svg" alt="Pluxee / Sodexo" className={logoHeight} />
        </span>
      )}
    </div>
  );
}
