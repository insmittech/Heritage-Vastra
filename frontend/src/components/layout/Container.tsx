import type { ReactNode } from 'react';

export interface ContainerProps {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}

export function Container({ children, className = '', narrow = false }: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 sm:px-6 lg:px-10 ${
        narrow ? 'max-w-4xl' : 'max-w-[1440px]'
      } ${className}`}
    >
      {children}
    </div>
  );
}
