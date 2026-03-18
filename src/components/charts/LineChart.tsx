import { useEffect, useRef } from 'react';

interface DataPoint {
  date: string;
  value: number;
  label?: string;
}

interface LineChartProps {
  data: DataPoint[];
  height?: number;
  color?: string;
  fillColor?: string;
  showGrid?: boolean;
  showLabels?: boolean;
  showTooltip?: boolean;
  title?: string;
}

export const LineChart = ({
  data,
  height = 300,
  color = '#3B82F6',
  fillColor = 'rgba(59, 130, 246, 0.1)',
  showGrid = true,
  showLabels = true,
  title
}: LineChartProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    const width = rect.width;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Find min/max values
    const values = data.map(d => d.value);
    const maxValue = Math.max(...values) || 1;
    const minValue = Math.min(...values, 0);
    const valueRange = maxValue - minValue || 1;

    // Draw grid
    if (showGrid) {
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 0.5;
      
      // Horizontal grid lines
      for (let i = 0; i <= 5; i++) {
        const y = padding.top + (i / 5) * chartHeight;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
      }
    }

    // Draw labels
    if (showLabels) {
      ctx.fillStyle = '#6B7280';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'right';
      
      // Y-axis labels
      for (let i = 0; i <= 5; i++) {
        const value = maxValue - (i / 5) * valueRange;
        const y = padding.top + (i / 5) * chartHeight;
        ctx.fillText(Math.round(value).toString(), padding.left - 8, y + 4);
      }

      // X-axis labels
      ctx.textAlign = 'center';
      const step = Math.ceil(data.length / 6);
      data.forEach((d, i) => {
        if (i % step === 0 || i === data.length - 1) {
          const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
          const dateStr = new Date(d.date).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
          });
          ctx.fillText(dateStr, x, height - 10);
        }
      });
    }

    // Draw fill area
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top + chartHeight);
    
    data.forEach((d, i) => {
      const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
      const y = padding.top + (1 - (d.value - minValue) / valueRange) * chartHeight;
      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    
    ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    data.forEach((d, i) => {
      const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
      const y = padding.top + (1 - (d.value - minValue) / valueRange) * chartHeight;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    // Draw points
    data.forEach((d, i) => {
      const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
      const y = padding.top + (1 - (d.value - minValue) / valueRange) * chartHeight;
      
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

  }, [data, height, color, fillColor, showGrid, showLabels]);

  return (
    <div className="w-full">
      {title && (
        <h3 className="text-sm font-medium text-gray-700 mb-3">{title}</h3>
      )}
      <canvas 
        ref={canvasRef} 
        style={{ width: '100%', height }} 
        className="w-full"
      />
    </div>
  );
};

export default LineChart;
