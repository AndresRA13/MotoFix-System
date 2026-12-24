import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { useTheme } from '../../context/ThemeContext';

export default function StatusChart({ orders }) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const { isLight } = useTheme();

  useEffect(() => {
    if (!canvasRef.current) return;

    const counts = {
      recibida: orders.filter((o) => o.status === 'recibida').length,
      diagnostico: orders.filter((o) => o.status === 'diagnostico').length,
      reparacion: orders.filter((o) => o.status === 'reparacion').length,
      lista: orders.filter((o) => o.status === 'lista').length,
      entregada: orders.filter((o) => o.status === 'entregada').length
    };

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const tickColor = isLight ? '#475569' : '#9ca3af';
    const gridColor = isLight ? '#e2e8f0' : '#1f293d';

    const ctx = canvasRef.current.getContext('2d');
    chartInstanceRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: [
          'Recibidas',
          'Diagnóstico',
          'En Reparación',
          'Listas para Entrega',
          'Entregadas/Cobradas'
        ],
        datasets: [
          {
            label: 'Cantidad de Motos',
            data: [
              counts.recibida,
              counts.diagnostico,
              counts.reparacion,
              counts.lista,
              counts.entregada
            ],
            backgroundColor: ['#3b82f6', '#8b5cf6', '#ed1c2b', '#10b981', '#06b6d4'],
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: tickColor },
            grid: { color: gridColor }
          },
          x: {
            ticks: {
              color: tickColor,
              font: { size: 10 },
              maxRotation: 35
            },
            grid: { display: false }
          }
        }
      }
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [orders, isLight]);

  return (
    <div style={{ height: '260px', position: 'relative' }}>
      <canvas ref={canvasRef}></canvas>
    </div>
  );
}

