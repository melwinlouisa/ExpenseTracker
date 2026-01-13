/**
 * Chart Manager for Advanced Financial Visualizations
 * Extends existing Chart.js setup with new chart types and interactive features
 */
class ChartManager {
  constructor() {
    this.charts = new Map(); // Store chart instances for cleanup
    this.defaultColors = [
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
    ];
    this.chartDefaults = this.setupChartDefaults();
  }

  /**
   * Setup default Chart.js configurations
   */
  setupChartDefaults() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 15,
            usePointStyle: true,
            font: { size: 12 }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: '#fff',
          bodyColor: '#fff',
          borderColor: '#374151',
          borderWidth: 1,
          cornerRadius: 8,
          displayColors: true
        }
      },
      interaction: {
        intersect: false,
        mode: 'index'
      }
    };
  }

  /**
   * Create cash flow line chart with multiple datasets
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Cash flow data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createCashFlowChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    // Destroy existing chart if it exists
    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'line',
      data: {
        labels: data.labels || [],
        datasets: [
          {
            label: 'Incoming',
            data: data.incoming || [],
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 3,
            fill: false,
            tension: 0.4,
            pointBackgroundColor: '#10B981',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7
          },
          {
            label: 'Outgoing',
            data: data.outgoing || [],
            borderColor: '#EF4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderWidth: 3,
            fill: false,
            tension: 0.4,
            pointBackgroundColor: '#EF4444',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7
          },
          {
            label: 'Net Flow',
            data: data.netFlow || [],
            borderColor: '#3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#3B82F6',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7
          }
        ]
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: { color: '#6B7280' }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: {
              color: '#6B7280',
              callback: function(value) {
                return '$' + value.toFixed(0);
              }
            }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create subscription cost analysis chart
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Subscription data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createSubscriptionChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'doughnut',
      data: {
        labels: data.labels || [],
        datasets: [{
          data: data.values || [],
          backgroundColor: data.colors || this.defaultColors,
          borderColor: '#fff',
          borderWidth: 2,
          hoverBorderWidth: 3
        }]
      },
      options: {
        ...this.chartDefaults,
        cutout: '60%',
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                const label = context.label || '';
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const percentage = ((value / total) * 100).toFixed(1);
                return `${label}: $${value.toFixed(2)} (${percentage}%)`;
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create category trends bar chart
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Category trend data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createCategoryTrendsChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'bar',
      data: {
        labels: data.labels || [],
        datasets: [{
          label: 'Amount',
          data: data.values || [],
          backgroundColor: data.colors || this.defaultColors,
          borderColor: data.colors || this.defaultColors,
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false
        }]
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#6B7280' }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: {
              color: '#6B7280',
              callback: function(value) {
                return '$' + value.toFixed(0);
              }
            }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create stacked bar chart for report comparisons
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Comparison data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createComparisonChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'bar',
      data: {
        labels: data.labels || [],
        datasets: data.datasets || []
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: { color: '#6B7280' }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: {
              color: '#6B7280',
              callback: function(value) {
                return '$' + value.toFixed(0);
              }
            }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create area chart for cumulative data
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Area chart data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createAreaChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'line',
      data: {
        labels: data.labels || [],
        datasets: data.datasets.map((dataset, index) => ({
          ...dataset,
          fill: true,
          tension: 0.4,
          borderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          backgroundColor: dataset.backgroundColor || `${this.defaultColors[index]}20`,
          borderColor: dataset.borderColor || this.defaultColors[index]
        }))
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: { color: '#6B7280' }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: {
              color: '#6B7280',
              callback: function(value) {
                return '$' + value.toFixed(0);
              }
            }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create scatter plot for correlation analysis
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Scatter plot data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createScatterChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    const chartConfig = {
      type: 'scatter',
      data: {
        datasets: data.datasets.map((dataset, index) => ({
          ...dataset,
          backgroundColor: dataset.backgroundColor || this.defaultColors[index],
          borderColor: dataset.borderColor || this.defaultColors[index],
          pointRadius: 6,
          pointHoverRadius: 8
        }))
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            type: 'linear',
            position: 'bottom',
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: { color: '#6B7280' }
          },
          y: {
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: { color: '#6B7280' }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return `${context.dataset.label}: (${context.parsed.x}, ${context.parsed.y})`;
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Create heatmap-style chart for seasonal patterns
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Heatmap data
   * @param {object} options - Chart options
   * @returns {Chart} Chart instance
   */
  createHeatmapChart(canvasId, data, options = {}) {
    const ctx = this.getCanvasContext(canvasId);
    if (!ctx) return null;

    this.destroyChart(canvasId);

    // For heatmap, we'll use a bar chart with custom styling
    const chartConfig = {
      type: 'bar',
      data: {
        labels: data.labels || [],
        datasets: [{
          label: data.label || 'Intensity',
          data: data.values || [],
          backgroundColor: data.values.map(value => {
            const intensity = Math.min(value / Math.max(...data.values), 1);
            return `rgba(59, 130, 246, ${0.2 + intensity * 0.8})`;
          }),
          borderColor: '#3B82F6',
          borderWidth: 1
        }]
      },
      options: {
        ...this.chartDefaults,
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#6B7280' }
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(156, 163, 175, 0.2)' },
            ticks: { color: '#6B7280' }
          }
        },
        plugins: {
          ...this.chartDefaults.plugins,
          tooltip: {
            ...this.chartDefaults.plugins.tooltip,
            callbacks: {
              label: function(context) {
                return `${context.dataset.label}: ${context.parsed.y}`;
              }
            }
          }
        },
        ...options
      }
    };

    const chart = new Chart(ctx, chartConfig);
    this.charts.set(canvasId, chart);
    return chart;
  }

  /**
   * Add drill-down functionality to charts
   * @param {string} canvasId - Canvas element ID
   * @param {function} onDrillDown - Callback function for drill-down events
   */
  addDrillDownFunctionality(canvasId, onDrillDown) {
    const chart = this.charts.get(canvasId);
    if (!chart) return;

    const canvas = chart.canvas;
    canvas.addEventListener('click', (event) => {
      const points = chart.getElementsAtEventForMode(event, 'nearest', { intersect: true }, true);
      
      if (points.length > 0) {
        const firstPoint = points[0];
        const label = chart.data.labels[firstPoint.index];
        const value = chart.data.datasets[firstPoint.datasetIndex].data[firstPoint.index];
        const datasetLabel = chart.data.datasets[firstPoint.datasetIndex].label;
        
        onDrillDown({
          label,
          value,
          datasetLabel,
          index: firstPoint.index,
          datasetIndex: firstPoint.datasetIndex
        });
      }
    });
  }

  /**
   * Update chart data dynamically
   * @param {string} canvasId - Canvas element ID
   * @param {object} newData - New data to update
   */
  updateChartData(canvasId, newData) {
    const chart = this.charts.get(canvasId);
    if (!chart) return;

    if (newData.labels) {
      chart.data.labels = newData.labels;
    }

    if (newData.datasets) {
      chart.data.datasets = newData.datasets;
    } else if (newData.values) {
      chart.data.datasets[0].data = newData.values;
    }

    chart.update('active');
  }

  /**
   * Export chart as image
   * @param {string} canvasId - Canvas element ID
   * @param {string} format - Image format ('png', 'jpeg')
   * @returns {string} Base64 encoded image data
   */
  exportChart(canvasId, format = 'png') {
    const chart = this.charts.get(canvasId);
    if (!chart) return null;

    return chart.toBase64Image(`image/${format}`, 1.0);
  }

  /**
   * Get canvas context with error handling
   * @param {string} canvasId - Canvas element ID
   * @returns {CanvasRenderingContext2D|null} Canvas context
   */
  getCanvasContext(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.error(`Canvas element with ID '${canvasId}' not found`);
      return null;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.error(`Failed to get 2D context for canvas '${canvasId}'`);
      return null;
    }

    return ctx;
  }

  /**
   * Destroy chart instance and clean up
   * @param {string} canvasId - Canvas element ID
   */
  destroyChart(canvasId) {
    const existingChart = this.charts.get(canvasId);
    if (existingChart) {
      existingChart.destroy();
      this.charts.delete(canvasId);
    }
  }

  /**
   * Destroy all charts and clean up
   */
  destroyAllCharts() {
    this.charts.forEach((chart, canvasId) => {
      chart.destroy();
    });
    this.charts.clear();
  }

  /**
   * Get chart instance by canvas ID
   * @param {string} canvasId - Canvas element ID
   * @returns {Chart|null} Chart instance
   */
  getChart(canvasId) {
    return this.charts.get(canvasId) || null;
  }

  /**
   * Check if chart exists
   * @param {string} canvasId - Canvas element ID
   * @returns {boolean} True if chart exists
   */
  hasChart(canvasId) {
    return this.charts.has(canvasId);
  }

  /**
   * Get all active chart IDs
   * @returns {string[]} Array of canvas IDs
   */
  getActiveChartIds() {
    return Array.from(this.charts.keys());
  }

  /**
   * Apply responsive design to all charts
   */
  makeChartsResponsive() {
    this.charts.forEach((chart) => {
      chart.resize();
    });
  }
}

module.exports = ChartManager;