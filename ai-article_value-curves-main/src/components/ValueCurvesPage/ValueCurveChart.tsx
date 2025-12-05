import React, { forwardRef } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Legend,
  ChartOptions,
} from 'chart.js';

ChartJS.register(
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Legend
);

interface Rating {
  attribute: string;
  self: number;
  comp1: number;
  comp2: number;
}

interface ValueCurveChartProps {
  attributeRatings: {
    attribute: string;
    self: number;
    comp1: number;
    comp2: number;
    highlightedAttributes?: string[];
    optimized?: boolean;
  }[];
  companyName: string;
  comp1Name: string;
  comp2Name: string;
}

const ValueCurveChart = forwardRef<ChartJS, ValueCurveChartProps>(
  (
    { attributeRatings, companyName, comp1Name, comp2Name, optimized = false },
    ref
  ) => {
  const labels = attributeRatings.map(r =>
    r.attribute.length > 25
      ? r.attribute.match(/.{1,25}(\s|$)/g)?.map(s => s.trim()) || [r.attribute]
      : r.attribute
  );

  const applyJitter = (datasets: { label: string; data: number[] }[]): { label: string; data: number[] }[] => {
  const numAttributes = datasets[0]?.data.length || 0;
  const jittered = datasets.map(ds => ({ ...ds, data: [...ds.data] }));

  for (let i = 0; i < numAttributes; i++) {
    const valuesAtIndex = datasets.map(ds => ds.data[i]);

    const groups: Record<string, [number, number][]> = {};

    valuesAtIndex.forEach((val, idx) => {
      if (typeof val !== 'number' || isNaN(val)) return; // 🚫 skip non-numeric
      const key = val.toFixed(2);
      if (!groups[key]) groups[key] = [];
      groups[key].push([idx, val]);
    });

    Object.values(groups).forEach(group => {
      if (group.length > 1) {
        const step = 0.04;
        const center = group[0][1];
        const start = center - ((group.length - 1) * step) / 2;
        group.forEach(([dsIndex], offset) => {
          const jitteredValue = parseFloat((start + offset * step).toFixed(2));
          jittered[dsIndex].data[i] = jitteredValue;
        });
      }
    });
  }

  return jittered;
};


  const rawDatasets = [
    {
      label: companyName || 'You',
      data: attributeRatings.map(r => r.self),
      borderColor: '#1EB02F',
      backgroundColor: '#1EB02F',
      fill: false,
      clip: false,
      borderDash: [],
      borderWidth: 4
    },
    {
      label: comp1Name,
      data: attributeRatings.map(r => r.comp1),
      borderColor: '#e64cae',
      backgroundColor: '#e64cae',
      fill: false,
      clip: false,
      borderDash: [5, 8]
    },
    {
      label: comp2Name,
      data: attributeRatings.map(r => r.comp2),
      borderColor: '#4c53e6',
      backgroundColor: '#4c53e6',
      fill: false,
      clip: false,
      borderDash: [3, 3]
    }
  ];

  const data = {
    labels,
    datasets: applyJitter(rawDatasets)
  };

  const options: ChartOptions<'line'> = {
    indexAxis: 'y',
    maintainAspectRatio: false,
    responsive: true,
    animation: optimized ? false : undefined,
    layout: {
      padding: {
        top: 20,
        bottom: 20,
        left: 10,
        right: 10
      }
    },
    elements: {
      point: {
        radius: 4
      },
      line: {
        borderWidth: 2,
        clip: false
      }
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 5,
          boxHeight: 5,
          padding: 30
        }
      },
      title: {
        display: true,
        text: 'Value Curve Comparison',
        text: optimized
          ? 'Optimized Value Curve Comparison'
          : 'Value Curve Comparison',
        font: {
          size: 18
        },
        padding: {
          top: 10,
          bottom: 30
        }
      }
    },
    scales: {
      x: {
        min: 0,
        max: 6,
        ticks: {
          stepSize: 1,
          font: {
            size: 12
          },
          callback: function (value) {
            return value === 0 || value === 6 ? '' : value;
          }
        }
      },

      y: {
        type: 'category',
        ticks: {
          font: {
            size: 14
          }
        }
      }
    }
  };

  return (
     <div className="value-curve-chart-container" style={{ height: `${Math.max(attributeRatings.length * 40, 600)}px`, }}>
       <Line
         ref={ref as React.Ref<ChartJS>}
         data={data}
         options={options}
       />
     </div>
   );
  }   
);

export default ValueCurveChart;
