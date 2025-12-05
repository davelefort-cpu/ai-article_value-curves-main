// src/utils/chartSetup.ts
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Tooltip,
  Legend
} from 'chart.js';

export const registerCharts = () => {
  ChartJS.register(
    LineElement,
    PointElement,
    LinearScale,
    Title,
    CategoryScale,
    Tooltip,
    Legend
  );

  // completely disable all animations / transitions
  ChartJS.defaults.animation = false;
  ChartJS.defaults.animation = { duration: 0 };
  
};

