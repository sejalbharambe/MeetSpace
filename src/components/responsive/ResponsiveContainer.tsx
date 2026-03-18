import { ReactNode } from 'react';
import { useResponsive } from '../../hooks/useResponsive';

interface ResponsiveContainerProps {
  children: ReactNode;
  className?: string;
  mobilePadding?: string;
  tabletPadding?: string;
  laptopPadding?: string;
  desktopPadding?: string;
}

export function ResponsiveContainer({
  children,
  className = '',
  mobilePadding = 'px-4',
  tabletPadding = 'px-6',
  laptopPadding = 'px-8',
  desktopPadding = 'px-12',
}: ResponsiveContainerProps) {
  const { deviceType } = useResponsive();

  const paddingClass = {
    mobile: mobilePadding,
    tablet: tabletPadding,
    laptop: laptopPadding,
    desktop: desktopPadding,
  }[deviceType];

  return (
    <div className={`w-full max-w-7xl mx-auto ${paddingClass} ${className}`}>
      {children}
    </div>
  );
}

interface ResponsiveGridProps {
  children: ReactNode;
  className?: string;
  mobileCols?: number;
  tabletCols?: number;
  laptopCols?: number;
  desktopCols?: number;
  gap?: string;
}

export function ResponsiveGrid({
  children,
  className = '',
  mobileCols = 1,
  tabletCols = 2,
  laptopCols = 3,
  desktopCols = 4,
  gap = 'gap-4',
}: ResponsiveGridProps) {
  const { deviceType } = useResponsive();

  const cols = {
    mobile: mobileCols,
    tablet: tabletCols,
    laptop: laptopCols,
    desktop: desktopCols,
  }[deviceType];

  return (
    <div 
      className={`grid ${gap} ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {children}
    </div>
  );
}

interface ShowOnDeviceProps {
  children: ReactNode;
  devices: ('mobile' | 'tablet' | 'laptop' | 'desktop')[];
}

export function ShowOnDevice({ children, devices }: ShowOnDeviceProps) {
  const { deviceType } = useResponsive();

  if (!devices.includes(deviceType)) {
    return null;
  }

  return <>{children}</>;
}

interface HideOnDeviceProps {
  children: ReactNode;
  devices: ('mobile' | 'tablet' | 'laptop' | 'desktop')[];
}

export function HideOnDevice({ children, devices }: HideOnDeviceProps) {
  const { deviceType } = useResponsive();

  if (devices.includes(deviceType)) {
    return null;
  }

  return <>{children}</>;
}
