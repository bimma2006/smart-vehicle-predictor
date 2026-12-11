import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const CostChart = ({ chartData }) => {
  const data = {
    labels: chartData.map((item) => item.month),
    datasets: [
      {
        label: 'Fuel',
        data: chartData.map((item) => item.fuel),
        backgroundColor: '#d4af37',
        borderRadius: 4,
        maxBarThickness: 20,
      },
      {
        label: 'Maintenance',
        data: chartData.map((item) => item.maintenance),
        backgroundColor: '#f4f4f5',
        borderRadius: 4,
        maxBarThickness: 20,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#09090b',
        borderColor: 'rgba(212, 175, 55, 0.4)',
        borderWidth: 1,
        titleColor: '#f5d061',
        bodyColor: '#ffffff',
        callbacks: {
          label: (context) => `${context.dataset.label}: Rs. ${context.parsed.y.toLocaleString()}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#d4af37' },
      },
      y: {
        beginAtZero: true,
        grid: { display: false },
        border: { display: false },
        ticks: { display: false },
      },
    },
  };

  return <Bar data={data} options={options} aria-label="Monthly fuel and maintenance costs" role="img" />;
};

export default CostChart;
