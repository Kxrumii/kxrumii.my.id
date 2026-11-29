import type { MouseEvent } from 'react';
import { NavLink, type NavLinkProps } from 'react-router';
import { useTransitionNavigate, type GoOptions } from '../hooks/useTransitionNavigate';

type TransitionLinkProps = Omit<NavLinkProps, 'to'> & {
  to: string;
  direction?: GoOptions['direction'];
};

/**
 * NavLink yang pindah halaman lewat `useTransitionNavigate` (View Transition + elemen yang terbang).
 * Klik dengan modifier (tab baru, dsb.) tetap ditangani browser seperti link biasa.
 */
export function TransitionLink({ to, direction, onClick, replace, ...props }: TransitionLinkProps) {
  const go = useTransitionNavigate();
  return (
    <NavLink
      {...props}
      to={to}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        go(to, { direction, replace });
      }}
    />
  );
}
