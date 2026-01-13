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
    
    // Check if Chart.js is available
    if (typeof Chart === 'undefined') {
      console.warn('⚠️ Chart.js is not loaded. Charts will not be available.');
      this.chartJsAvailable = false;
    } else {
      this.chartJsAvailable = true;
      console.log('✅ Chart.js is available');
    }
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
          position: 'top',
          labels: {
            usePointStyle: true,
            padding: 20
          }
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: '#fff',
          bodyColor: '#fff',
          borderColor: '#333',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(0, 0, 0, 0.1)'
          }
        },
        y: {
          grid: {
            color: 'rgba(0, 0, 0, 0.1)'
          },
          beginAtZero: true
        }
      }
    };
  }

  /**
   * Create a cash flow chart
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Chart data
   * @param {object} options - Chart options
   */
  createCashFlowChart(canvasId, data, options = {}) {
    if (!this.chartJsAvailable) {
      console.error('❌ Chart.js is not available. Cannot create chart.');
      return null;
    }

    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.error(`❌ Canvas element with ID '${canvasId}' not found`);
      return null;
    }

    // Destroy existing chart if it exists
    if (this.charts.has(canvasId)) {
      this.charts.get(canvasId).destroy();
    }

    const ctx = canvas.getContext('2d');
    
    const chartConfig = {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Income',
            data: data.incoming,
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            fill: false,
            tension: 0.4
          },
          {
            label: 'Expenses',
            data: data.outgoing,
            borderColor: '#EF4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            fill: false,
            tension: 0.4
          },
          {
            label: 'Net Flow',
            data: data.netFlow,
            borderColor: '#3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            fill: false,
            tension: 0.4
          }
        ]
      },
      options: {
        ...this.chartDefaults,
        ...options,
        scales: {
          ...this.chartDefaults.scales,
          y: {
            ...this.chartDefaults.scales.y,
            ticks: {
              callback: function(value) {
                return new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(value);
              }
            }
          }
        }
      }
    };

    try {
      const chart = new Chart(ctx, chartConfig);
      this.charts.set(canvasId, chart);
      console.log(`✅ Cash flow chart created successfully for ${canvasId}`);
      return chart;
    } catch (error) {
      console.error(`❌ Error creating cash flow chart for ${canvasId}:`, error);
      return null;
    }
  }

  /**
   * Create a heatmap chart (placeholder - can be enhanced later)
   * @param {string} canvasId - Canvas element ID
   * @param {object} data - Chart data
   */
  createHeatmapChart(canvasId, data) {
    if (!this.chartJsAvailable) {
      console.error('❌ Chart.js is not available. Cannot create chart.');
      return null;
    }

    // For now, create a simple bar chart as a placeholder
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.error(`❌ Canvas element with ID '${canvasId}' not found`);
      return null;
    }

    // Destroy existing chart if it exists
    if (this.charts.has(canvasId)) {
      this.charts.get(canvasId).destroy();
    }

    const ctx = canvas.getContext('2d');
    
    const chartConfig = {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [{
          label: data.label || 'Values',
          data: data.values,
          backgroundColor: this.defaultColors[0],
          borderColor: this.defaultColors[0],
          borderWidth: 1
        }]
      },
      options: {
        ...this.chartDefaults,
        scales: {
          ...this.chartDefaults.scales,
          y: {
            ...this.chartDefaults.scales.y,
            ticks: {
              callback: function(value) {
                return new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD'
                }).format(value);
              }
            }
          }
        }
      }
    };

    try {
      const chart = new Chart(ctx, chartConfig);
      this.charts.set(canvasId, chart);
      console.log(`✅ Heatmap chart created successfully for ${canvasId}`);
      return chart;
    } catch (error) {
      console.error(`❌ Error creating heatmap chart for ${canvasId}:`, error);
      return null;
    }
  }

  /**
   * Export chart as image
   * @param {string} canvasId - Canvas element ID
   * @param {string} format - Image format (png, jpeg)
   */
  exportChart(canvasId, format = 'png') {
    const chart = this.charts.get(canvasId);
    if (!chart) {
      console.error(`❌ Chart with ID '${canvasId}' not found`);
      return null;
    }

    try {
      return chart.toBase64Image(`image/${format}`, 1.0);
    } catch (error) {
      console.error(`❌ Error exporting chart ${canvasId}:`, error);
      return null;
    }
  }

  /**
   * Destroy a specific chart
   * @param {string} canvasId - Canvas element ID
   */
  destroyChart(canvasId) {
    const chart = this.charts.get(canvasId);
    if (chart) {
      try {
        chart.destroy();
        this.charts.delete(canvasId);
        console.log(`✅ Chart ${canvasId} destroyed successfully`);
      } catch (error) {
        console.error(`❌ Error destroying chart ${canvasId}:`, error);
      }
    }
  }

  /**
   * Destroy all charts
   */
  destroyAllCharts() {
    this.charts.forEach((chart, canvasId) => {
      try {
        chart.destroy();
      } catch (error) {
        console.error(`❌ Error destroying chart ${canvasId}:`, error);
      }
    });
    this.charts.clear();
    console.log('✅ All charts destroyed successfully');
  }
}

// Debug: Log that ChartManager is loaded
console.log('✅ ChartManager class loaded successfully');

// Make sure it's available globally
if (typeof window !== 'undefined') {
  window.ChartManager = ChartManager;
}