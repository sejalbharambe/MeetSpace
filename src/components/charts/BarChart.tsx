import { useEffect, useRef } from 'react';

interface BarDataPoint {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarDataPoint[];
  height?: number;
  color?: string;
  showLabels?: boolean;
  showValues?: boolean;
  horizontal?: boolean;
  title?: string;
}

export const BarChart = ({
  data,
  height = 250,
  color = '#3B82F6',
  showLabels = true,
  showValues = true,
  horizontal = false,
  title
}: BarChartProps) => {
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
    const padding = { 
      top: 20, 
      right: 20, 
      bottom: horizontal ? 20 : 50, 
      left: horizontal ? 80 : 50 
    };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Find max value
    const maxValue = Math.max(...data.map(d => d.value)) || 1;

    if (horizontal) {
      // Horizontal bars
      const barHeight = Math.min(30, chartHeight / data.length - 8);
      const gap = 8;

      data.forEach((d, i) => {
        const y = padding.top + i * (barHeight + gap);
        const barWidth = (d.value / maxValue) * chartWidth;

        // Draw bar
        ctx.fillStyle = d.color || color;
        ctx.beginPath();
        ctx.roundRect(padding.left, y, barWidth, barHeight, 4);
        ctx.fill();

        // Draw label
        if (showLabels) {
          ctx.fillStyle = '#6B7280';
          ctx.font = '11px Inter, sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.label, padding.left - 8, y + barHeight / 2);
        }

        // Draw value
        if (showValues) {
          ctx.fillStyle = '#1F2937';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(d.value.toString(), padding.left + barWidth + 8, y + barHeight / 2);
        }
      });
    } else {
      // Vertical bars
      const barWidth = Math.min(40, chartWidth / data.length - 16);
      const gap = (chartWidth - barWidth * data.length) / (data.length + 1);

      // Draw grid lines
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 5; i++) {
        const y = padding.top + (i / 5) * chartHeight;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
      }

      // Draw Y-axis labels
      if (showLabels) {
        ctx.fillStyle = '#6B7280';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
          const value = maxValue - (i / 5) * maxValue;
          const y = padding.top + (i / 5) * chartHeight;
          ctx.fillText(Math.round(value).toString(), padding.left - 8, y + 4);
        }
      }

      data.forEach((d, i) => {
        const x = padding.left + gap + i * (barWidth + gap);
        const barHeight = (d.value / maxValue) * chartHeight;
        const y = padding.top + chartHeight - barHeight;

        // Draw bar with rounded top
        ctx.fillStyle = d.color || color;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [4, 4, 0, 0]);
        ctx.fill();

        // Draw label
        if (showLabels) {
          ctx.fillStyle = '#6B7280';
          ctx.font = '11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.save();
          ctx.translate(x + barWidth / 2, height - 10);
          ctx.rotate(-Math.PI / 6);
          ctx.fillText(d.label.substring(0, 10), 0, 0);
          ctx.restore();
        }

        // Draw value on top
        if (showValues && barHeight > 20) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(d.value.toString(), x + barWidth / 2, y + 14);
        }
      });
    }

  }, [data, height, color, showLabels, showValues, horizontal]);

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

export default BarChart;
