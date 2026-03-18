import { useEffect, useRef } from 'react';

interface PieDataPoint {
  name: string;
  value: number;
  color?: string;
}

interface PieChartProps {
  data: PieDataPoint[];
  size?: number;
  showLegend?: boolean;
  title?: string;
  donut?: boolean;
}

const DEFAULT_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Green
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
];

export const PieChart = ({
  data,
  size = 200,
  showLegend = true,
  title,
  donut = false
}: PieChartProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size for retina
    canvas.width = size * 2;
    canvas.height = size * 2;
    ctx.scale(2, 2);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = (size / 2) - 10;
    const innerRadius = donut ? radius * 0.6 : 0;

    // Calculate total
    const total = data.reduce((sum, d) => sum + d.value, 0) || 1;

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    // Draw slices
    let startAngle = -Math.PI / 2;

    data.forEach((d, i) => {
      const sliceAngle = (d.value / total) * Math.PI * 2;
      const endAngle = startAngle + sliceAngle;
      const color = d.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length];

      // Draw slice
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Add subtle shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2;

      startAngle = endAngle;
    });

    // Draw donut hole
    if (donut) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'transparent';
      ctx.fill();

      // Draw center text
      ctx.fillStyle = '#1F2937';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(total.toString(), centerX, centerY - 8);
      ctx.font = '11px Inter, sans-serif';
      ctx.fillStyle = '#6B7280';
      ctx.fillText('Total', centerX, centerY + 10);
    }

  }, [data, size, donut]);

  return (
    <div className="flex flex-col items-center">
      {title && (
        <h3 className="text-sm font-medium text-gray-700 mb-4">{title}</h3>
      )}
      
      <div className={`flex ${showLegend ? 'flex-col md:flex-row' : ''} items-center gap-6`}>
        <canvas 
          ref={canvasRef} 
          style={{ width: size, height: size }}
        />
        
        {showLegend && (
          <div className="flex flex-col gap-2">
            {data.map((d, i) => (
              <div key={d.name} className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: d.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length] }}
                />
                <span className="text-sm text-gray-600">{d.name}</span>
                <span className="text-sm font-medium text-gray-900 ml-auto">{d.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PieChart;
