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
        backgroundColor: '#3b82f6',
        borderRadius: 4,
        maxBarThickness: 20,
      },
      {
        label: 'Maintenance',
        data: chartData.map((item) => item.maintenance),
        backgroundColor: '#10b981',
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
        callbacks: {
          label: (context) => `${context.dataset.label}: Rs. ${(context.parsed.y * 500).toLocaleString()}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: '#64748b' },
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
